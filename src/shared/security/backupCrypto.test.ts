import { describe, expect, it } from 'vitest'
import {
  decryptBackupPayload,
  encryptBackupPayload,
  isEncryptedBackupEnvelope,
} from './backupCrypto'

describe('backupCrypto', () => {
  it('encrypts and decrypts backup payload', async () => {
    const plain = JSON.stringify({ format: 'askald-warehouse-backup', version: 1, data: { test: true } })
    const envelope = await encryptBackupPayload(plain, 'strong-password-123')

    expect(isEncryptedBackupEnvelope(envelope)).toBe(true)
    expect(envelope.ciphertext).not.toContain('test')

    const decrypted = await decryptBackupPayload(envelope, 'strong-password-123')
    expect(decrypted).toBe(plain)
  })

  it('rejects wrong password', async () => {
    const envelope = await encryptBackupPayload('{"a":1}', 'correct-password')
    await expect(decryptBackupPayload(envelope, 'wrong-password')).rejects.toThrow(
      'Неверный пароль или повреждённый файл backup',
    )
  })
})
