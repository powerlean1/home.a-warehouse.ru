export const BACKUP_FORMAT = 'askald-warehouse-backup' as const

export const BACKUP_KDF_ITERATIONS = 310_000

const SALT_BYTES = 16
const IV_BYTES = 12

export interface EncryptedBackupEnvelope {
  format: typeof BACKUP_FORMAT
  version: 2
  encrypted: true
  algorithm: 'AES-GCM'
  kdf: 'PBKDF2-SHA256'
  iterations: number
  salt: string
  iv: string
  ciphertext: string
  exportedAt: string
}

function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return bytes
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder()
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  )

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: BACKUP_KDF_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptBackupPayload(plainJson: string, password: string): Promise<EncryptedBackupEnvelope> {
  const salt = randomBytes(SALT_BYTES)
  const iv = randomBytes(IV_BYTES)
  const key = await deriveKey(password, salt)
  const encoder = new TextEncoder()
  const ciphertextBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(plainJson),
  )

  return {
    format: BACKUP_FORMAT,
    version: 2,
    encrypted: true,
    algorithm: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: BACKUP_KDF_ITERATIONS,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertextBuffer)),
    exportedAt: new Date().toISOString(),
  }
}

export async function decryptBackupPayload(envelope: EncryptedBackupEnvelope, password: string): Promise<string> {
  if (envelope.format !== BACKUP_FORMAT || envelope.version !== 2 || !envelope.encrypted) {
    throw new Error('Неподдерживаемый формат backup')
  }

  const salt = fromBase64(envelope.salt)
  const iv = fromBase64(envelope.iv)
  const ciphertext = fromBase64(envelope.ciphertext)
  const key = await deriveKey(password, salt)

  try {
    const plainBuffer = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
    return new TextDecoder().decode(plainBuffer)
  } catch {
    throw new Error('Неверный пароль или повреждённый файл backup')
  }
}

export function isEncryptedBackupEnvelope(value: unknown): value is EncryptedBackupEnvelope {
  if (!value || typeof value !== 'object') return false
  const record = value as Partial<EncryptedBackupEnvelope>
  return (
    record.format === BACKUP_FORMAT &&
    record.version === 2 &&
    record.encrypted === true &&
    typeof record.salt === 'string' &&
    typeof record.iv === 'string' &&
    typeof record.ciphertext === 'string'
  )
}
