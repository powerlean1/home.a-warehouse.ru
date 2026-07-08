import { beforeEach, describe, expect, it } from 'vitest'
import 'fake-indexeddb/auto'

import { db } from '@/shared/api/local/db'
import {
  buildPhotoExportUrl,
  createExportPhotoToken,
  createPhotoExportUrls,
  purgeExpiredExportPhotoTokens,
  resolveExportPhoto,
  revokeExportPhotoTokensBySessionId,
} from '@/shared/api/local/exportPhotoTokenService'

describe('exportPhotoTokenService', () => {
  beforeEach(async () => {
    await db.delete()
    await db.open()
  })

  it('builds export photo URL without session id in query', () => {
    const url = buildPhotoExportUrl('token-1')
    expect(url).toBe('http://localhost/export/photos/token-1')
    expect(url).not.toContain('sid=')
  })

  it('creates token for Dexie photo ref', async () => {
    const token = await createExportPhotoToken('photo-abc', 'sess-1')
    const record = await db.exportPhotoTokens.get(token)

    expect(record).toMatchObject({
      photoId: 'photo-abc',
      sessionId: 'sess-1',
    })
    expect(record?.expiresAt).toBeGreaterThan(Date.now())
    expect(record?.inlineData).toBeUndefined()
  })

  it('migrates legacy inline photo ref to photos table', async () => {
    const inline = 'data:image/png;base64,iVBORw0KGgo='
    const token = await createExportPhotoToken(inline, 'sess-1')
    const record = await db.exportPhotoTokens.get(token)

    expect(record?.inlineData).toBeUndefined()
    expect(record?.photoId).toBeTruthy()

    const result = await resolveExportPhoto(token)
    expect(result.ok).toBe(true)
  })

  it('creates unique URLs for each photo ref', async () => {
    const urlByRef = await createPhotoExportUrls(['photo-1', 'photo-2', 'photo-1'], 'sess-1')

    expect(urlByRef.size).toBe(2)
    expect(urlByRef.get('photo-1')).toContain('/export/photos/')
    expect(urlByRef.get('photo-1')).not.toContain('sid=')
  })

  it('resolves export photo by token only', async () => {
    await db.photos.add({
      id: 'photo-1',
      blob: new Blob(['png'], { type: 'image/png' }),
      mimeType: 'image/png',
      createdAt: '2026-01-01T00:00:00.000Z',
    })

    const token = await createExportPhotoToken('photo-1', 'sess-1')
    const result = await resolveExportPhoto(token)

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.mimeType).toBe('image/png')
    }
  })

  it('rejects expired token', async () => {
    await db.exportPhotoTokens.put({
      token: 'expired-token',
      photoId: 'photo-1',
      sessionId: 'sess-1',
      expiresAt: Date.now() - 1_000,
      createdAt: '2026-01-01T00:00:00.000Z',
    })

    const result = await resolveExportPhoto('expired-token')
    expect(result).toEqual({ ok: false, reason: 'expired' })
  })

  it('purges expired tokens', async () => {
    await db.exportPhotoTokens.put({
      token: 'expired-token',
      sessionId: 'sess-1',
      expiresAt: Date.now() - 1_000,
      createdAt: '2026-01-01T00:00:00.000Z',
    })

    const removed = await purgeExpiredExportPhotoTokens()

    expect(removed).toBe(1)
    expect(await db.exportPhotoTokens.get('expired-token')).toBeUndefined()
  })

  it('revokes tokens by session id', async () => {
    await db.exportPhotoTokens.bulkPut([
      {
        token: 'token-1',
        photoId: 'photo-1',
        sessionId: 'sess-1',
        expiresAt: Date.now() + 60_000,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      {
        token: 'token-2',
        photoId: 'photo-2',
        sessionId: 'sess-2',
        expiresAt: Date.now() + 60_000,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ])

    const removed = await revokeExportPhotoTokensBySessionId('sess-1')

    expect(removed).toBe(1)
    expect(await db.exportPhotoTokens.get('token-1')).toBeUndefined()
    expect(await db.exportPhotoTokens.get('token-2')).toBeTruthy()
  })
})
