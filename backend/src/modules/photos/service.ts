import { eq, lt } from 'drizzle-orm'
import type { S3Client } from '@aws-sdk/client-s3'
import type { Env } from '../../config/env.js'
import { isS3Configured } from '../../config/env.js'
import type { Database } from '../../db/index.js'
import { exportPhotoTokens, photos } from '../../db/schema.js'
import { generateId, nowIso } from '../../lib/id.js'
import { getPhotoObject, getPhotoPresignedUrl, uploadPhoto } from '../../lib/s3.js'
import { validateImageBuffer } from '../../lib/validateImage.js'
import { assertItemOwner } from '../auth/service.js'

export async function uploadItemPhoto(
  db: Database,
  s3: S3Client | null,
  env: Env,
  userId: string,
  buffer: Buffer,
  mimeType: string,
) {
  if (!s3 || !isS3Configured(env)) {
    throw new Error('Object Storage не настроен')
  }
  const validationError = validateImageBuffer(buffer, mimeType)
  if (validationError) {
    throw new Error(validationError)
  }

  const id = generateId()
  const s3Key = `photos/${userId}/${id}`
  await uploadPhoto(s3, env, s3Key, buffer, mimeType)

  const now = nowIso()
  await db.insert(photos).values({
    id,
    userId,
    s3Key,
    mimeType,
    size: buffer.length,
    createdAt: now,
  })

  return id
}

export async function getPhotoRedirectUrl(
  db: Database,
  s3: S3Client | null,
  env: Env,
  userId: string,
  photoId: string,
) {
  if (!s3 || !isS3Configured(env)) {
    throw new Error('Object Storage не настроен')
  }
  const [photo] = await db.select().from(photos).where(eq(photos.id, photoId)).limit(1)
  if (!photo || photo.userId !== userId) {
    throw new Error('Photo not found')
  }

  return getPhotoPresignedUrl(s3, env, photo.s3Key)
}

export async function getPhotoForUser(
  db: Database,
  s3: S3Client | null,
  env: Env,
  userId: string,
  photoId: string,
): Promise<{ mimeType: string; body: Buffer }> {
  if (!s3 || !isS3Configured(env)) {
    throw new Error('Object Storage не настроен')
  }
  const [photo] = await db.select().from(photos).where(eq(photos.id, photoId)).limit(1)
  if (!photo || photo.userId !== userId) {
    throw new Error('Photo not found')
  }

  return getPhotoObject(s3, env, photo.s3Key)
}

export async function purgeExpiredExportTokens(db: Database): Promise<void> {
  await db.delete(exportPhotoTokens).where(lt(exportPhotoTokens.expiresAt, Date.now()))
}

export async function createExportPhotoTokens(
  db: Database,
  env: Env,
  userId: string,
  sessionId: string,
  photoIds: string[],
  frontendUrl: string,
): Promise<Record<string, string>> {
  await purgeExpiredExportTokens(db)
  const uniqueIds = [...new Set(photoIds.filter(Boolean))]
  const urls: Record<string, string> = {}

  for (const photoId of uniqueIds) {
    await assertPhotoOwnedByUser(db, userId, photoId)

    const token = generateId()
    await db.insert(exportPhotoTokens).values({
      token,
      photoId,
      sessionId,
      expiresAt: Date.now() + env.EXPORT_TOKEN_TTL_MS,
      createdAt: nowIso(),
    })
    urls[photoId] = `${frontendUrl}/export/photos/${token}`
  }

  return urls
}

export async function resolveExportPhoto(
  db: Database,
  s3: S3Client | null,
  env: Env,
  token: string,
): Promise<{ mimeType: string; body: Buffer } | { reason: 'not_found' | 'expired' }> {
  const [record] = await db
    .select()
    .from(exportPhotoTokens)
    .where(eq(exportPhotoTokens.token, token))
    .limit(1)

  if (!record) {
    return { reason: 'not_found' }
  }

  if (record.expiresAt < Date.now()) {
    return { reason: 'expired' }
  }

  if (!record.photoId) {
    return { reason: 'not_found' }
  }

  if (!s3 || !isS3Configured(env)) {
    return { reason: 'not_found' }
  }

  const [photo] = await db.select().from(photos).where(eq(photos.id, record.photoId)).limit(1)
  if (!photo) {
    return { reason: 'not_found' }
  }

  const object = await getPhotoObject(s3, env, photo.s3Key)
  return { mimeType: object.mimeType, body: object.body }
}

export async function assertPhotoOwnedByUser(
  db: Database,
  userId: string,
  photoId: string,
): Promise<void> {
  const [photo] = await db.select().from(photos).where(eq(photos.id, photoId)).limit(1)
  if (!photo || photo.userId !== userId) {
    throw new Error('Photo not found')
  }
}

export { assertItemOwner }
