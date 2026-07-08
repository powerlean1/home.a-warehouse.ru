import { describe, expect, it } from 'vitest'
import { saveItemPhoto } from './photoService'
import { db } from './db'

const PNG_HEADER = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x00,
])

describe('photoService', () => {
  it('stores photo blob and returns id', async () => {
    const file = new File([PNG_HEADER], 'item.png', { type: 'image/png' })
    const photoId = await saveItemPhoto(file)

    const stored = await db.photos.get(photoId)
    expect(stored?.mimeType).toBe('image/png')
  })
})
