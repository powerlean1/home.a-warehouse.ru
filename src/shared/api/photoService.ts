import { isApiDataSource } from '@/shared/api/remote/client'
import {
  deleteItemPhoto as deleteLocalItemPhoto,
  getItemPhotoUrl as getLocalItemPhotoUrl,
  isLegacyPhotoRef,
  revokeItemPhotoUrl as revokeLocalItemPhotoUrl,
  saveItemPhoto as saveLocalItemPhoto,
} from '@/shared/api/local/photoService'
import { apiUpload, getApiBaseUrlForLinks } from '@/shared/api/remote/client'

export { isLegacyPhotoRef }

export async function saveItemPhoto(file: File): Promise<string> {
  if (isApiDataSource()) {
    const result = await apiUpload('/photos', file)
    return result.id
  }
  return saveLocalItemPhoto(file)
}

export async function getItemPhotoUrl(photoRef: string | undefined): Promise<string | undefined> {
  if (!photoRef) return undefined
  if (isLegacyPhotoRef(photoRef)) return photoRef

  if (isApiDataSource()) {
    return `${getApiBaseUrlForLinks()}/photos/${photoRef}`
  }

  return getLocalItemPhotoUrl(photoRef)
}

export async function deleteItemPhoto(photoRef: string | undefined): Promise<void> {
  if (!photoRef || isLegacyPhotoRef(photoRef)) return

  if (isApiDataSource()) {
    return
  }

  return deleteLocalItemPhoto(photoRef)
}

export function revokeItemPhotoUrl(photoRef: string | undefined): void {
  if (!photoRef || isLegacyPhotoRef(photoRef) || isApiDataSource()) return
  revokeLocalItemPhotoUrl(photoRef)
}

export async function resolvePhotoForExport(photoRef: string | undefined): Promise<string> {
  if (!photoRef) return ''
  if (isLegacyPhotoRef(photoRef)) return photoRef

  if (isApiDataSource()) {
    return `${getApiBaseUrlForLinks()}/photos/${photoRef}`
  }

  const { resolvePhotoForExport: resolveLocal } = await import('@/shared/api/local/photoService')
  return resolveLocal(photoRef)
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
