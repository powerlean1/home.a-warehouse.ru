import { and, asc, desc, eq, inArray } from 'drizzle-orm'
import type { S3Client } from '@aws-sdk/client-s3'
import type { Env } from '../../config/env.js'
import type { Database } from '../../db/index.js'
import { boxes, cells, items, shelves, warehouses, zones } from '../../db/schema.js'
import { generateId, nowIso } from '../../lib/id.js'
import { mapBox, mapCell, mapItem, mapShelf, mapWarehouse, mapZone } from '../../lib/mappers.js'
import { buildContainerQrPath, sanitizeName } from '../../lib/sanitize.js'
import {
  assertBoxOwner,
  assertCellOwner,
  assertItemOwner,
  assertShelfOwner,
  assertWarehouseOwner,
  assertZoneOwner,
  createZonesForWarehouse,
  deleteItemsWithPhotos,
  deletePhotoById,
} from '../auth/service.js'
import { sanitizeArticle, sanitizeNotes, sanitizeTags } from '../../lib/sanitize.js'

export async function listWarehouses(db: Database, userId: string) {
  const rows = await db
    .select()
    .from(warehouses)
    .where(eq(warehouses.userId, userId))
    .orderBy(desc(warehouses.createdAt))

  return rows.map(mapWarehouse)
}

export async function getWarehouse(db: Database, userId: string, id: string) {
  const warehouse = await assertWarehouseOwner(db, id, userId)
  return mapWarehouse(warehouse)
}

export async function createWarehouse(
  db: Database,
  userId: string,
  dto: { name: string; type: 'shelves' | 'boxes'; zoneNames?: string[] },
) {
  const now = nowIso()
  const id = generateId()

  await db.insert(warehouses).values({
    id,
    userId,
    name: sanitizeName(dto.name),
    type: dto.type,
    createdAt: now,
    updatedAt: now,
  })

  await createZonesForWarehouse(db, id, dto.zoneNames)

  return mapWarehouse({
    id,
    name: sanitizeName(dto.name),
    type: dto.type,
    createdAt: now,
    updatedAt: now,
  })
}

export async function updateWarehouse(
  db: Database,
  userId: string,
  id: string,
  data: { name?: string },
) {
  const existing = await assertWarehouseOwner(db, id, userId)
  const now = nowIso()
  const name = data.name !== undefined ? sanitizeName(data.name) : existing.name

  const [updated] = await db
    .update(warehouses)
    .set({ name, updatedAt: now })
    .where(eq(warehouses.id, id))
    .returning()

  return mapWarehouse(updated)
}

export async function deleteWarehouse(
  db: Database,
  s3: S3Client | null,
  env: Env,
  userId: string,
  id: string,
) {
  await assertWarehouseOwner(db, id, userId)

  const zoneRows = await db.select().from(zones).where(eq(zones.warehouseId, id))
  const zoneIds = zoneRows.map((z) => z.id)

  const shelfRows = zoneIds.length
    ? await db.select().from(shelves).where(inArray(shelves.zoneId, zoneIds))
    : []
  const boxRows = zoneIds.length
    ? await db.select().from(boxes).where(inArray(boxes.zoneId, zoneIds))
    : []

  const parentIds = [...shelfRows.map((s) => s.id), ...boxRows.map((b) => b.id)]
  const itemRows = parentIds.length
    ? await db.select().from(items).where(inArray(items.parentId, parentIds))
    : []

  await deleteItemsWithPhotos(
    db,
    s3,
    env,
    itemRows.map((i) => i.id),
  )

  await db.delete(warehouses).where(eq(warehouses.id, id))
}

export async function getWarehouseStats(db: Database, userId: string, warehouseId: string) {
  const warehouse = await assertWarehouseOwner(db, warehouseId, userId)
  const zoneRows = await db.select().from(zones).where(eq(zones.warehouseId, warehouseId))
  const zoneIds = zoneRows.map((z) => z.id)

  let containerRows: { id: string }[] = []
  if (zoneIds.length) {
    containerRows =
      warehouse.type === 'shelves'
        ? await db.select({ id: shelves.id }).from(shelves).where(inArray(shelves.zoneId, zoneIds))
        : await db.select({ id: boxes.id }).from(boxes).where(inArray(boxes.zoneId, zoneIds))
  }

  const parentIds = containerRows.map((c) => c.id)
  const itemRows = parentIds.length
    ? await db.select().from(items).where(inArray(items.parentId, parentIds))
    : []

  const lowStockCount = itemRows.filter(
    (item) => item.lowStockThreshold !== null && item.quantity <= item.lowStockThreshold,
  ).length

  return {
    totalItems: itemRows.length,
    totalZones: zoneRows.length,
    totalContainers: containerRows.length,
    lowStockCount,
  }
}

export async function exportWarehouseData(db: Database, userId: string, warehouseId: string) {
  const warehouse = await assertWarehouseOwner(db, warehouseId, userId)
  const zoneRows = await db
    .select()
    .from(zones)
    .where(eq(zones.warehouseId, warehouseId))
    .orderBy(asc(zones.order))

  const zoneIds = zoneRows.map((z) => z.id)

  let shelfRows: (typeof shelves.$inferSelect)[] = []
  let boxRows: (typeof boxes.$inferSelect)[] = []

  if (zoneIds.length) {
    if (warehouse.type === 'shelves') {
      shelfRows = await db.select().from(shelves).where(inArray(shelves.zoneId, zoneIds))
      shelfRows.sort((a, b) => {
        const zoneOrderDiff =
          zoneRows.findIndex((z) => z.id === a.zoneId) - zoneRows.findIndex((z) => z.id === b.zoneId)
        return zoneOrderDiff !== 0 ? zoneOrderDiff : a.order - b.order
      })
    } else {
      boxRows = await db.select().from(boxes).where(inArray(boxes.zoneId, zoneIds))
      boxRows.sort((a, b) => {
        const zoneOrderDiff =
          zoneRows.findIndex((z) => z.id === a.zoneId) - zoneRows.findIndex((z) => z.id === b.zoneId)
        return zoneOrderDiff !== 0 ? zoneOrderDiff : a.order - b.order
      })
    }
  }

  const shelfIds = shelfRows.map((s) => s.id)
  const cellRows = shelfIds.length
    ? await db.select().from(cells).where(inArray(cells.shelfId, shelfIds))
    : []

  const parentIds = [...shelfIds, ...boxRows.map((b) => b.id)]
  const itemRows = parentIds.length
    ? await db.select().from(items).where(inArray(items.parentId, parentIds))
    : []

  return {
    warehouse: mapWarehouse(warehouse),
    zones: zoneRows.map(mapZone),
    shelves: shelfRows.map(mapShelf),
    boxes: boxRows.map(mapBox),
    cells: cellRows.map(mapCell),
    items: itemRows.map(mapItem),
  }
}

export async function listZones(db: Database, userId: string, warehouseId: string) {
  await assertWarehouseOwner(db, warehouseId, userId)
  const rows = await db
    .select()
    .from(zones)
    .where(eq(zones.warehouseId, warehouseId))
    .orderBy(asc(zones.order))

  return rows.map(mapZone)
}

export async function createZone(
  db: Database,
  userId: string,
  warehouseId: string,
  name: string,
) {
  await assertWarehouseOwner(db, warehouseId, userId)
  const existing = await db.select().from(zones).where(eq(zones.warehouseId, warehouseId))
  const now = nowIso()
  const id = generateId()

  const [zone] = await db
    .insert(zones)
    .values({
      id,
      warehouseId,
      name: sanitizeName(name),
      order: existing.length,
      updatedAt: now,
    })
    .returning()

  return mapZone(zone)
}

export async function getZoneById(db: Database, userId: string, zoneId: string) {
  const { zone } = await assertZoneOwner(db, zoneId, userId)
  return mapZone(zone)
}

export async function deleteZone(
  db: Database,
  s3: S3Client | null,
  env: Env,
  userId: string,
  zoneId: string,
) {
  await assertZoneOwner(db, zoneId, userId)

  const shelfRows = await db.select().from(shelves).where(eq(shelves.zoneId, zoneId))
  const boxRows = await db.select().from(boxes).where(eq(boxes.zoneId, zoneId))
  const parentIds = [...shelfRows.map((s) => s.id), ...boxRows.map((b) => b.id)]
  const itemRows = parentIds.length
    ? await db.select().from(items).where(inArray(items.parentId, parentIds))
    : []

  await deleteItemsWithPhotos(
    db,
    s3,
    env,
    itemRows.map((i) => i.id),
  )

  await db.delete(zones).where(eq(zones.id, zoneId))
}

export async function listShelvesByZone(db: Database, userId: string, zoneId: string) {
  await assertZoneOwner(db, zoneId, userId)
  const rows = await db
    .select()
    .from(shelves)
    .where(eq(shelves.zoneId, zoneId))
    .orderBy(asc(shelves.order))

  return rows.map(mapShelf)
}

export async function listBoxesByZone(db: Database, userId: string, zoneId: string) {
  await assertZoneOwner(db, zoneId, userId)
  const rows = await db
    .select()
    .from(boxes)
    .where(eq(boxes.zoneId, zoneId))
    .orderBy(asc(boxes.order))

  return rows.map(mapBox)
}

export async function getShelf(db: Database, userId: string, shelfId: string) {
  const { shelf } = await assertShelfOwner(db, shelfId, userId)
  return mapShelf(shelf)
}

export async function getBox(db: Database, userId: string, boxId: string) {
  const { box } = await assertBoxOwner(db, boxId, userId)
  return mapBox(box)
}

export async function createShelf(
  db: Database,
  userId: string,
  zoneId: string,
  name: string,
) {
  const { zone, warehouse } = await assertZoneOwner(db, zoneId, userId)
  const existing = await db.select().from(shelves).where(eq(shelves.zoneId, zoneId))
  const now = nowIso()
  const id = generateId()

  const [shelf] = await db
    .insert(shelves)
    .values({
      id,
      zoneId,
      name: sanitizeName(name),
      order: existing.length,
      updatedAt: now,
      qrCode: buildContainerQrPath(warehouse.id, id),
    })
    .returning()

  void zone
  return mapShelf(shelf)
}

export async function createBox(
  db: Database,
  userId: string,
  zoneId: string,
  dto: { name: string; label?: string },
) {
  const { warehouse } = await assertZoneOwner(db, zoneId, userId)
  const existing = await db.select().from(boxes).where(eq(boxes.zoneId, zoneId))
  const now = nowIso()
  const id = generateId()

  const [box] = await db
    .insert(boxes)
    .values({
      id,
      zoneId,
      name: sanitizeName(dto.name),
      label: dto.label ? sanitizeName(dto.label) : null,
      order: existing.length,
      updatedAt: now,
      qrCode: buildContainerQrPath(warehouse.id, id),
    })
    .returning()

  return mapBox(box)
}

export async function updateShelf(
  db: Database,
  userId: string,
  shelfId: string,
  data: { name?: string; zoneId?: string; unassignedLabel?: string },
) {
  const { shelf } = await assertShelfOwner(db, shelfId, userId)
  const now = nowIso()

  const [updated] = await db
    .update(shelves)
    .set({
      name: data.name !== undefined ? sanitizeName(data.name) : shelf.name,
      zoneId: data.zoneId ?? shelf.zoneId,
      unassignedLabel:
        data.unassignedLabel !== undefined ? sanitizeName(data.unassignedLabel) : shelf.unassignedLabel,
      updatedAt: now,
    })
    .where(eq(shelves.id, shelfId))
    .returning()

  return mapShelf(updated)
}

export async function deleteShelf(
  db: Database,
  s3: S3Client | null,
  env: Env,
  userId: string,
  shelfId: string,
) {
  await assertShelfOwner(db, shelfId, userId)
  const itemRows = await db.select().from(items).where(eq(items.parentId, shelfId))
  await deleteItemsWithPhotos(
    db,
    s3,
    env,
    itemRows.map((i) => i.id),
  )
  await db.delete(shelves).where(eq(shelves.id, shelfId))
}

export async function deleteBox(
  db: Database,
  s3: S3Client | null,
  env: Env,
  userId: string,
  boxId: string,
) {
  await assertBoxOwner(db, boxId, userId)
  const itemRows = await db.select().from(items).where(eq(items.parentId, boxId))
  await deleteItemsWithPhotos(
    db,
    s3,
    env,
    itemRows.map((i) => i.id),
  )
  await db.delete(boxes).where(eq(boxes.id, boxId))
}

export async function listCells(db: Database, userId: string, shelfId: string) {
  await assertShelfOwner(db, shelfId, userId)
  const rows = await db
    .select()
    .from(cells)
    .where(eq(cells.shelfId, shelfId))
    .orderBy(asc(cells.order))

  return rows.map(mapCell)
}

export async function getCell(db: Database, userId: string, cellId: string) {
  const { cell } = await assertCellOwner(db, cellId, userId)
  return mapCell(cell)
}

export async function createCell(
  db: Database,
  userId: string,
  shelfId: string,
  name: string,
) {
  await assertShelfOwner(db, shelfId, userId)
  const existing = await db.select().from(cells).where(eq(cells.shelfId, shelfId))
  const now = nowIso()
  const id = generateId()

  const [cell] = await db
    .insert(cells)
    .values({
      id,
      shelfId,
      name: sanitizeName(name),
      order: existing.length,
      updatedAt: now,
    })
    .returning()

  return mapCell(cell)
}

export async function updateCell(
  db: Database,
  userId: string,
  cellId: string,
  data: { name?: string },
) {
  const { cell } = await assertCellOwner(db, cellId, userId)
  const now = nowIso()

  const [updated] = await db
    .update(cells)
    .set({
      name: data.name !== undefined ? sanitizeName(data.name) : cell.name,
      updatedAt: now,
    })
    .where(eq(cells.id, cellId))
    .returning()

  return mapCell(updated)
}

export async function deleteCell(db: Database, userId: string, cellId: string) {
  await assertCellOwner(db, cellId, userId)
  await db.update(items).set({ cellId: null }).where(eq(items.cellId, cellId))
  await db.delete(cells).where(eq(cells.id, cellId))
}

export async function listItemsByParent(
  db: Database,
  userId: string,
  parentId: string,
  parentType: 'shelf' | 'box',
) {
  if (parentType === 'shelf') {
    await assertShelfOwner(db, parentId, userId)
  } else {
    await assertBoxOwner(db, parentId, userId)
  }

  const rows = await db
    .select()
    .from(items)
    .where(and(eq(items.parentId, parentId), eq(items.parentType, parentType)))

  return rows.map(mapItem)
}

export async function getItem(db: Database, userId: string, itemId: string) {
  const item = await assertItemOwner(db, itemId, userId)
  return mapItem(item)
}

export async function createItem(
  db: Database,
  userId: string,
  dto: {
    parentId: string
    parentType: 'shelf' | 'box'
    cellId?: string
    name: string
    article?: string
    quantity: number
    unit?: string
    photo?: string
    notes?: string
    tags?: string[]
    lowStockThreshold?: number
  },
) {
  if (dto.parentType === 'shelf') {
    await assertShelfOwner(db, dto.parentId, userId)
  } else {
    await assertBoxOwner(db, dto.parentId, userId)
  }

  const now = nowIso()
  const id = generateId()
  const [item] = await db
    .insert(items)
    .values({
      id,
      parentId: dto.parentId,
      parentType: dto.parentType,
      cellId: dto.cellId ?? null,
      name: sanitizeName(dto.name),
      article: sanitizeArticle(dto.article) ?? null,
      quantity: dto.quantity,
      unit: dto.unit ?? null,
      photo: dto.photo ?? null,
      notes: sanitizeNotes(dto.notes) ?? null,
      tags: sanitizeTags(dto.tags) ?? null,
      lowStockThreshold: dto.lowStockThreshold ?? null,
      updatedAt: now,
    })
    .returning()

  return mapItem(item)
}

export async function updateItem(
  db: Database,
  s3: S3Client | null,
  env: Env,
  userId: string,
  itemId: string,
  dto: Partial<{
    cellId?: string
    name: string
    article?: string
    quantity: number
    unit?: string
    photo?: string
    notes?: string
    tags?: string[]
    lowStockThreshold?: number
  }>,
) {
  const existing = await assertItemOwner(db, itemId, userId)

  if (dto.photo !== undefined && dto.photo !== existing.photo && existing.photo) {
    await deletePhotoById(db, s3, env, existing.photo)
  }
  const now = nowIso()

  const [updated] = await db
    .update(items)
    .set({
      cellId: dto.cellId !== undefined ? dto.cellId : existing.cellId,
      name: dto.name !== undefined ? sanitizeName(dto.name) : existing.name,
      article:
        dto.article !== undefined ? (sanitizeArticle(dto.article) ?? null) : existing.article,
      quantity: dto.quantity ?? existing.quantity,
      unit: dto.unit !== undefined ? (dto.unit ?? null) : existing.unit,
      photo: dto.photo !== undefined ? (dto.photo ?? null) : existing.photo,
      notes: dto.notes !== undefined ? (sanitizeNotes(dto.notes) ?? null) : existing.notes,
      tags: dto.tags !== undefined ? (sanitizeTags(dto.tags) ?? null) : existing.tags,
      lowStockThreshold:
        dto.lowStockThreshold !== undefined
          ? (dto.lowStockThreshold ?? null)
          : existing.lowStockThreshold,
      updatedAt: now,
    })
    .where(eq(items.id, itemId))
    .returning()

  return mapItem(updated)
}

export async function deleteItem(
  db: Database,
  s3: S3Client | null,
  env: Env,
  userId: string,
  itemId: string,
) {
  const existing = await assertItemOwner(db, itemId, userId)
  if (existing.photo) {
    await deletePhotoById(db, s3, env, existing.photo)
  }
  await db.delete(items).where(eq(items.id, itemId))
}

export async function listItemsByWarehouse(db: Database, userId: string, warehouseId: string) {
  const warehouse = await assertWarehouseOwner(db, warehouseId, userId)
  const zoneRows = await db.select().from(zones).where(eq(zones.warehouseId, warehouseId))
  const zoneIds = zoneRows.map((z) => z.id)
  if (!zoneIds.length) return []

  const containerRows =
    warehouse.type === 'shelves'
      ? await db.select({ id: shelves.id }).from(shelves).where(inArray(shelves.zoneId, zoneIds))
      : await db.select({ id: boxes.id }).from(boxes).where(inArray(boxes.zoneId, zoneIds))

  const parentIds = containerRows.map((c) => c.id)
  if (!parentIds.length) return []

  const rows = await db.select().from(items).where(inArray(items.parentId, parentIds))
  return rows.map(mapItem)
}

export async function getItemCountsByParentIds(
  db: Database,
  userId: string,
  parentIds: string[],
): Promise<Record<string, number>> {
  if (!parentIds.length) return {}

  for (const parentId of parentIds) {
    const [shelf] = await db.select().from(shelves).where(eq(shelves.id, parentId)).limit(1)
    if (shelf) {
      await assertShelfOwner(db, parentId, userId)
      continue
    }
    await assertBoxOwner(db, parentId, userId)
  }

  const rows = await db.select().from(items).where(inArray(items.parentId, parentIds))
  const counts: Record<string, number> = Object.fromEntries(parentIds.map((id) => [id, 0]))

  for (const item of rows) {
    counts[item.parentId] = (counts[item.parentId] ?? 0) + 1
  }

  return counts
}
