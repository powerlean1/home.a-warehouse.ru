import { encryptBackupPayload } from '@/shared/security/backupCrypto'
import { downloadFile } from './downloadFile'
import { safeFileName } from './safeFileName'
import { buildPlainWarehouseBackupV1 } from './buildWarehouseBackup'

export async function downloadWarehouseBackup(warehouseId: string, password: string): Promise<void> {
  const plainBackup = await buildPlainWarehouseBackupV1(warehouseId)
  if (!plainBackup) {
    throw new Error('Warehouse not found')
  }

  const plainJson = JSON.stringify(plainBackup)
  const encrypted = await encryptBackupPayload(plainJson, password)
  const fileName = `${safeFileName(plainBackup.data.warehouse.name)}.askald-backup`

  downloadFile(JSON.stringify(encrypted, null, 2), fileName, 'application/json;charset=utf-8')
}

/** @deprecated Use downloadWarehouseBackup */
export const downloadWarehouseDb = downloadWarehouseBackup
