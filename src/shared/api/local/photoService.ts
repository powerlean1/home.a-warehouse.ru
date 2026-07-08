import { db } from '@/shared/api/local/db'
import { generateId, nowIso } from '@/shared/lib/id'
import { validateImageFile } from '@/shared/security/validateImageFile'

const urlCache = new Map<string, string>()
const MAX_URL_CACHE_SIZE = 50

function cachePhotoUrl(photoRef: string, url: string): void {
  if (urlCache.has(photoRef)) {
    urlCache.delete(photoRef)
  } else if (urlCache.size >= MAX_URL_CACHE_SIZE) {
    const oldestKey = urlCache.keys().next().value
    if (oldestKey) {
      const oldestUrl = urlCache.get(oldestKey)
      if (oldestUrl) URL.revokeObjectURL(oldestUrl)
      urlCache.delete(oldestKey)
    }
  }

  urlCache.set(photoRef, url)
}

export function isLegacyPhotoRef(photoRef: string | undefined): boolean {
  return Boolean(photoRef?.startsWith('data:'))
}

export async function saveItemPhoto(file: File): Promise<string> {
  const validationError = await validateImageFile(file)
  if (validationError) {
    throw new Error(validationError)
  }

  const id = generateId()
  await db.photos.add({
    id,
    blob: file,
    mimeType: file.type,
    createdAt: nowIso(),
  })

  return id
}

export async function getItemPhotoUrl(photoRef: string | undefined): Promise<string | undefined> {
  if (!photoRef) return undefined
  if (isLegacyPhotoRef(photoRef)) return photoRef

  const cached = urlCache.get(photoRef)
  if (cached) return cached

  const record = await db.photos.get(photoRef)
  if (!record) return undefined

  const url = URL.createObjectURL(record.blob)
  cachePhotoUrl(photoRef, url)
  return url
}

export async function deleteItemPhoto(photoRef: string | undefined): Promise<void> {
  if (!photoRef || isLegacyPhotoRef(photoRef)) return

  const cached = urlCache.get(photoRef)
  if (cached) {
    URL.revokeObjectURL(cached)
    urlCache.delete(photoRef)
  }

  await db.photos.delete(photoRef)
}

export function revokeItemPhotoUrl(photoRef: string | undefined): void {
  if (!photoRef || isLegacyPhotoRef(photoRef)) return
  const cached = urlCache.get(photoRef)
  if (cached) {
    URL.revokeObjectURL(cached)
    urlCache.delete(photoRef)
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Failed to read photo blob'))
    }
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read photo blob'))
    reader.readAsDataURL(blob)
  })
}

/** Resolves photo ref to exportable data URL (legacy data: or blob from photos table). */
export async function resolvePhotoForExport(photoRef: string | undefined): Promise<string> {
  if (!photoRef) return ''
  if (isLegacyPhotoRef(photoRef)) return photoRef

  const record = await db.photos.get(photoRef)
  if (!record) return ''

  return blobToDataUrl(record.blob)
}

export async function resolvePhotosForExport(
  photoRefs: Array<string | undefined>,
): Promise<Map<string, string>> {
  const uniqueRefs = [...new Set(photoRefs.filter((ref): ref is string => Boolean(ref)))]
  const resolved = new Map<string, string>()

  await Promise.all(
    uniqueRefs.map(async (ref) => {
      resolved.set(ref, await resolvePhotoForExport(ref))
    }),
  )

  return resolved
}
