import { apiRequest, getApiBaseUrlForLinks, isApiDataSource } from '@/shared/api/remote/client'
import {
  buildPhotoExportUrl as buildLocalPhotoExportUrl,
  createExportPhotoToken as createLocalExportPhotoToken,
  createPhotoExportUrls as createLocalPhotoExportUrls,
  purgeExpiredExportPhotoTokens as purgeLocalExpiredExportPhotoTokens,
  resolveExportPhoto as resolveLocalExportPhoto,
  revokeExportPhotoTokensBySessionId as revokeLocalExportPhotoTokensBySessionId,
} from '@/shared/api/local/exportPhotoTokenService'

export async function purgeExpiredExportPhotoTokens(): Promise<number> {
  if (isApiDataSource()) {
    return 0
  }
  return purgeLocalExpiredExportPhotoTokens()
}

export async function revokeExportPhotoTokensBySessionId(sessionId: string): Promise<number> {
  if (isApiDataSource()) {
    return 0
  }
  return revokeLocalExportPhotoTokensBySessionId(sessionId)
}

export function buildPhotoExportUrl(token: string): string {
  return buildLocalPhotoExportUrl(token)
}

export async function createExportPhotoToken(
  photoRef: string,
  sessionId: string,
): Promise<string> {
  if (isApiDataSource()) {
    const result = await apiRequest<{ urls: Record<string, string> }>('/export/photos/tokens', {
      method: 'POST',
      json: { photoIds: [photoRef] },
    })
    const url = result.urls[photoRef]
    if (!url) {
      throw new Error('Failed to create export photo token')
    }
    return url.split('/').pop() ?? ''
  }

  return createLocalExportPhotoToken(photoRef, sessionId)
}

export async function createPhotoExportUrls(
  photoRefs: Array<string | undefined>,
  sessionId: string,
): Promise<Map<string, string>> {
  const uniqueRefs = [...new Set(photoRefs.filter((ref): ref is string => Boolean(ref)))]

  if (isApiDataSource()) {
    const result = await apiRequest<{ urls: Record<string, string> }>('/export/photos/tokens', {
      method: 'POST',
      json: { photoIds: uniqueRefs },
    })
    return new Map(Object.entries(result.urls))
  }

  return createLocalPhotoExportUrls(photoRefs, sessionId)
}

export type ExportPhotoAccessResult = {
  ok: true
  blob: Blob
  mimeType: string
}

export type ExportPhotoAccessError = {
  ok: false
  reason: 'not_found' | 'expired'
}

export async function resolveExportPhoto(
  token: string,
): Promise<ExportPhotoAccessResult | ExportPhotoAccessError> {
  if (isApiDataSource()) {
    const response = await fetch(`${getApiBaseUrlForLinks()}/export/photos/${token}`)
    if (response.status === 410) {
      return { ok: false, reason: 'expired' }
    }
    if (!response.ok) {
      return { ok: false, reason: 'not_found' }
    }

    const blob = await response.blob()
    return {
      ok: true,
      blob,
      mimeType: blob.type || response.headers.get('Content-Type') || 'image/png',
    }
  }

  return resolveLocalExportPhoto(token)
}
