import { describe, expect, it } from 'vitest'
import 'fake-indexeddb/auto'
import { db } from '@/shared/api/local/db'
import { encryptBackupPayload } from '@/shared/security/backupCrypto'
import { buildPlainWarehouseBackupV1 } from './buildWarehouseBackup'
import { importWarehouseBackup } from './importWarehouseBackup'

describe('importWarehouseBackup', () => {
  it('imports plain v1 backup', async () => {
    const now = new Date().toISOString()
    const warehouseId = 'wh-import-1'

    await db.warehouses.add({
      id: warehouseId,
      name: 'Тестовый склад',
      type: 'boxes',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local',
    })

    const plainBackup = await buildPlainWarehouseBackupV1(warehouseId)
    expect(plainBackup).not.toBeNull()

    const result = await importWarehouseBackup(JSON.stringify(plainBackup))
    expect(result.warehouseName).toBe('Тестовый склад (копия)')

    const imported = await db.warehouses.get(result.warehouseId)
    expect(imported?.name).toBe('Тестовый склад (копия)')
  })

  it('imports encrypted v2 backup', async () => {
    const now = new Date().toISOString()
    const warehouseId = 'wh-import-2'

    await db.warehouses.add({
      id: warehouseId,
      name: 'Склад шифр',
      type: 'shelves',
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local',
    })

    const plainBackup = await buildPlainWarehouseBackupV1(warehouseId)
    expect(plainBackup).not.toBeNull()

    const encrypted = await encryptBackupPayload(JSON.stringify(plainBackup), 'backup-password-123')
    const result = await importWarehouseBackup(JSON.stringify(encrypted), 'backup-password-123')

    expect(result.warehouseName).toContain('Склад шифр')
    const imported = await db.warehouses.get(result.warehouseId)
    expect(imported).toBeDefined()
  })
})
