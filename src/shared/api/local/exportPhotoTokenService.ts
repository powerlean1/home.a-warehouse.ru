import type { ExportPhotoToken } from '@/entities/export-photo-token/model/types'
import { isLegacyPhotoRef } from '@/shared/api/local/photoService'
import { db } from '@/shared/api/local/db'
import { generateId, nowIso } from '@/shared/lib/id'
import { EXPORT_TOKEN_TTL_MS } from '@/shared/security/constants'

const DEFAULT_APP_ORIGIN = 'http://localhost'

function getAppOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }
  return DEFAULT_APP_ORIGIN
}

export function buildPhotoExportUrl(token: string): string {
  return `${getAppOrigin()}/export/photos/${token}`
}

export async function purgeExpiredExportPhotoTokens(): Promise<number> {
  const now = Date.now()
  const expired = await db.exportPhotoTokens.where('expiresAt').below(now).toArray()

  if (!expired.length) return 0

  await db.exportPhotoTokens.bulkDelete(expired.map((record) => record.token))
  return expired.length
}

export async function revokeExportPhotoTokensBySessionId(sessionId: string): Promise<number> {
  const records = await db.exportPhotoTokens.where('sessionId').equals(sessionId).toArray()
  if (!records.length) return 0

  await db.exportPhotoTokens.bulkDelete(records.map((record) => record.token))
  return records.length
}

async function ensurePhotoIdForExport(photoRef: string): Promise<string> {
  if (!isLegacyPhotoRef(photoRef)) return photoRef

  const response = await fetch(photoRef)
  const blob = await response.blob()
  const id = generateId()

  await db.photos.add({
    id,
    blob,
    mimeType: blob.type || 'image/png',
    createdAt: nowIso(),
  })

  return id
}

export async function createExportPhotoToken(
  photoRef: string,
  sessionId: string,
): Promise<string> {
  await purgeExpiredExportPhotoTokens()

  const token = generateId()
  const photoId = await ensurePhotoIdForExport(photoRef)

  const record: ExportPhotoToken = {
    token,
    sessionId,
    photoId,
    expiresAt: Date.now() + EXPORT_TOKEN_TTL_MS,
    createdAt: nowIso(),
  }

  await db.exportPhotoTokens.put(record)
  return token
}

export async function createPhotoExportUrls(
  photoRefs: Array<string | undefined>,
  sessionId: string,
): Promise<Map<string, string>> {
  const uniqueRefs = [...new Set(photoRefs.filter((ref): ref is string => Boolean(ref)))]
  const urlByRef = new Map<string, string>()

  await Promise.all(
    uniqueRefs.map(async (ref) => {
      const token = await createExportPhotoToken(ref, sessionId)
      urlByRef.set(ref, buildPhotoExportUrl(token))
    }),
  )

  return urlByRef
}

export interface ExportPhotoAccessResult {
  ok: true
  blob: Blob
  mimeType: string
}

export interface ExportPhotoAccessError {
  ok: false
  reason: 'not_found' | 'expired'
}

export async function resolveExportPhoto(
  token: string,
): Promise<ExportPhotoAccessResult | ExportPhotoAccessError> {
  const record = await db.exportPhotoTokens.get(token)
  if (!record) {
    return { ok: false, reason: 'not_found' }
  }

  if (record.expiresAt < Date.now()) {
    return { ok: false, reason: 'expired' }
  }

  if (record.inlineData) {
    const response = await fetch(record.inlineData)
    const blob = await response.blob()
    return { ok: true, blob, mimeType: blob.type || 'image/png' }
  }

  if (!record.photoId) {
    return { ok: false, reason: 'not_found' }
  }

  const photo = await db.photos.get(record.photoId)
  if (!photo) {
    return { ok: false, reason: 'not_found' }
  }

  return { ok: true, blob: photo.blob, mimeType: photo.mimeType }
}
