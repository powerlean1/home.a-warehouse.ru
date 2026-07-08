import { eq, inArray, lt } from 'drizzle-orm'
import type { S3Client } from '@aws-sdk/client-s3'
import type { Env } from '../../config/env.js'
import type { Database } from '../../db/index.js'
import {
  boxes,
  cells,
  exportPhotoTokens,
  items,
  oauthPending,
  photos,
  sessions,
  shelves,
  users,
  warehouses,
  zones,
} from '../../db/schema.js'
import { generateId, nowIso } from '../../lib/id.js'
import { deletePhoto } from '../../lib/s3.js'
import { sanitizeName } from '../../lib/sanitize.js'

const SESSION_COOKIE = 'askald_session'
const OAUTH_PENDING_TTL_MS = 10 * 60 * 1000

export { SESSION_COOKIE }

export async function purgeExpiredOAuthPending(db: Database): Promise<void> {
  await db.delete(oauthPending).where(lt(oauthPending.expiresAt, Date.now()))
}

export async function saveOAuthPending(
  db: Database,
  data: {
    state: string
    provider: 'yandex' | 'vk'
    codeVerifier: string
    returnTo: string
    deviceId?: string
  },
): Promise<void> {
  await purgeExpiredOAuthPending(db)
  await db.insert(oauthPending).values({
    state: data.state,
    provider: data.provider,
    codeVerifier: data.codeVerifier,
    returnTo: data.returnTo,
    deviceId: data.deviceId,
    expiresAt: Date.now() + OAUTH_PENDING_TTL_MS,
    createdAt: nowIso(),
  })
}

export async function consumeOAuthPending(db: Database, state: string) {
  const [record] = await db
    .delete(oauthPending)
    .where(eq(oauthPending.state, state))
    .returning()

  if (!record || record.expiresAt < Date.now()) {
    return null
  }

  return record
}

export async function findOrCreateUser(
  db: Database,
  data: {
    provider: 'yandex' | 'vk'
    providerUserId: string
    name: string
    avatarUrl?: string
  },
) {
  const now = nowIso()
  const name = sanitizeName(data.name)

  const [user] = await db
    .insert(users)
    .values({
      id: generateId(),
      provider: data.provider,
      providerUserId: data.providerUserId,
      name,
      avatarUrl: data.avatarUrl,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [users.provider, users.providerUserId],
      set: {
        name,
        avatarUrl: data.avatarUrl,
        updatedAt: now,
      },
    })
    .returning()

  return user
}

export async function purgeExpiredSessions(db: Database): Promise<void> {
  await db.delete(sessions).where(lt(sessions.expiresAt, Date.now()))
}

export async function createSession(db: Database, env: Env, userId: string) {
  await purgeExpiredSessions(db)

  const session = {
    id: generateId(),
    userId,
    expiresAt: Date.now() + env.SESSION_TTL_MS,
    createdAt: nowIso(),
  }
  await db.insert(sessions).values(session)
  return session
}

export async function getSessionById(db: Database, sessionId: string) {
  const [session] = await db.select().from(sessions).where(eq(sessions.id, sessionId)).limit(1)
  if (!session || session.expiresAt < Date.now()) {
    return null
  }
  return session
}

export async function getUserBySession(db: Database, sessionId: string) {
  const session = await getSessionById(db, sessionId)
  if (!session) return null

  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1)
  if (!user) return null

  return { session, user }
}

export async function deleteSession(db: Database, sessionId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, sessionId))
}

export async function revokeExportTokensBySession(db: Database, sessionId: string): Promise<void> {
  await db.delete(exportPhotoTokens).where(eq(exportPhotoTokens.sessionId, sessionId))
}

export async function assertWarehouseOwner(db: Database, warehouseId: string, userId: string) {
  const [warehouse] = await db.select().from(warehouses).where(eq(warehouses.id, warehouseId)).limit(1)
  if (!warehouse || warehouse.userId !== userId) {
    throw new Error('Warehouse not found')
  }
  return warehouse
}

export async function assertZoneOwner(db: Database, zoneId: string, userId: string) {
  const [zone] = await db
    .select({ zone: zones, warehouse: warehouses })
    .from(zones)
    .innerJoin(warehouses, eq(zones.warehouseId, warehouses.id))
    .where(eq(zones.id, zoneId))
    .limit(1)

  if (!zone || zone.warehouse.userId !== userId) {
    throw new Error('Zone not found')
  }

  return zone
}

export async function assertShelfOwner(db: Database, shelfId: string, userId: string) {
  const [row] = await db
    .select({ shelf: shelves, warehouse: warehouses })
    .from(shelves)
    .innerJoin(zones, eq(shelves.zoneId, zones.id))
    .innerJoin(warehouses, eq(zones.warehouseId, warehouses.id))
    .where(eq(shelves.id, shelfId))
    .limit(1)

  if (!row || row.warehouse.userId !== userId) {
    throw new Error('Shelf not found')
  }

  return row
}

export async function assertBoxOwner(db: Database, boxId: string, userId: string) {
  const [row] = await db
    .select({ box: boxes, warehouse: warehouses })
    .from(boxes)
    .innerJoin(zones, eq(boxes.zoneId, zones.id))
    .innerJoin(warehouses, eq(zones.warehouseId, warehouses.id))
    .where(eq(boxes.id, boxId))
    .limit(1)

  if (!row || row.warehouse.userId !== userId) {
    throw new Error('Box not found')
  }

  return row
}

export async function assertCellOwner(db: Database, cellId: string, userId: string) {
  const [row] = await db
    .select({ cell: cells, warehouse: warehouses })
    .from(cells)
    .innerJoin(shelves, eq(cells.shelfId, shelves.id))
    .innerJoin(zones, eq(shelves.zoneId, zones.id))
    .innerJoin(warehouses, eq(zones.warehouseId, warehouses.id))
    .where(eq(cells.id, cellId))
    .limit(1)

  if (!row || row.warehouse.userId !== userId) {
    throw new Error('Cell not found')
  }

  return row
}

export async function assertItemOwner(db: Database, itemId: string, userId: string) {
  const [item] = await db.select().from(items).where(eq(items.id, itemId)).limit(1)
  if (!item) {
    throw new Error('Item not found')
  }

  if (item.parentType === 'shelf') {
    await assertShelfOwner(db, item.parentId, userId)
  } else {
    await assertBoxOwner(db, item.parentId, userId)
  }

  return item
}

export async function deletePhotoById(
  db: Database,
  s3: S3Client | null,
  env: Env,
  photoId: string,
): Promise<void> {
  const [photo] = await db.select().from(photos).where(eq(photos.id, photoId)).limit(1)
  if (!photo) return

  if (s3) {
    await deletePhoto(s3, env, photo.s3Key)
  }
  await db.delete(photos).where(eq(photos.id, photoId))
}

export async function deleteItemsWithPhotos(
  db: Database,
  s3: S3Client | null,
  env: Env,
  itemIds: string[],
): Promise<void> {
  if (!itemIds.length) return

  const rows = await db.select().from(items).where(inArray(items.id, itemIds))
  for (const item of rows) {
    if (item.photo) {
      await deletePhotoById(db, s3, env, item.photo)
    }
  }
  await db.delete(items).where(inArray(items.id, itemIds))
}

export async function createZonesForWarehouse(
  db: Database,
  warehouseId: string,
  zoneNames: string[] | undefined,
): Promise<void> {
  if (!zoneNames?.length) return

  const now = nowIso()
  await db.insert(zones).values(
    zoneNames.map((name, index) => ({
      id: generateId(),
      warehouseId,
      name: sanitizeName(name),
      order: index,
      updatedAt: now,
    })),
  )
}
