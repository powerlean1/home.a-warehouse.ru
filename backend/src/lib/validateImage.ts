const SIGNATURES: Array<{ mime: string; bytes: number[] }> = [
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47] },
  { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { mime: 'image/gif', bytes: [0x47, 0x49, 0x46] },
  { mime: 'image/webp', bytes: [0x52, 0x49, 0x46, 0x46] },
]

const ALLOWED_MIME_TYPES = new Set(SIGNATURES.map((entry) => entry.mime))

function matchesSignature(header: Uint8Array, signature: number[]): boolean {
  return signature.every((byte, index) => header[index] === byte)
}

export function validateImageBuffer(buffer: Buffer, mimeType: string): string | null {
  if (!mimeType.startsWith('image/')) {
    return 'Можно загрузить только изображение'
  }

  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return 'Поддерживаются только PNG, JPEG, GIF и WebP'
  }

  const header = new Uint8Array(buffer.subarray(0, 12))
  const signatureMatch = SIGNATURES.some(
    (entry) => entry.mime === mimeType && matchesSignature(header, entry.bytes),
  )

  if (!signatureMatch) {
    return 'Файл не является корректным изображением'
  }

  if (mimeType === 'image/webp') {
    const webpTag = String.fromCharCode(...header.slice(8, 12))
    if (webpTag !== 'WEBP') {
      return 'Файл не является корректным изображением WebP'
    }
  }

  return null
}
