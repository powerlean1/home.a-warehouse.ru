import { db } from '@/shared/api/local/db'
import { isLegacyPhotoRef } from '@/shared/api/local/photoService'
import { collectWarehouseExportData } from './collectWarehouseExportData'
import type { BackupPhotoEntry, PlainWarehouseBackupV1, WarehouseBackupData } from './backupTypes'
import { nowIso } from '@/shared/lib/id'

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (typeof result !== 'string') {
        reject(new Error('Не удалось прочитать фото'))
        return
      }
      const commaIndex = result.indexOf(',')
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result)
    }
    reader.onerror = () => reject(reader.error ?? new Error('Не удалось прочитать фото'))
    reader.readAsDataURL(blob)
  })
}

async function collectBackupPhotos(items: WarehouseBackupData['items']): Promise<BackupPhotoEntry[]> {
  const photoIds = [
    ...new Set(
      items
        .map((item) => item.photo)
        .filter((photo): photo is string => Boolean(photo) && !isLegacyPhotoRef(photo)),
    ),
  ]

  const photos: BackupPhotoEntry[] = []

  for (const id of photoIds) {
    const record = await db.photos.get(id)
    if (!record) continue

    photos.push({
      id: record.id,
      mimeType: record.mimeType,
      dataBase64: await blobToBase64(record.blob),
      createdAt: record.createdAt,
    })
  }

  return photos
}

export async function buildWarehouseBackupPayload(warehouseId: string): Promise<WarehouseBackupData | null> {
  const exportData = await collectWarehouseExportData(warehouseId)
  if (!exportData) return null

  const photos = await collectBackupPhotos(exportData.items)

  return {
    ...exportData,
    photos,
  }
}

export async function buildPlainWarehouseBackupV1(warehouseId: string): Promise<PlainWarehouseBackupV1 | null> {
  const data = await buildWarehouseBackupPayload(warehouseId)
  if (!data) return null

  return {
    format: 'askald-warehouse-backup',
    version: 1,
    exportedAt: nowIso(),
    data,
  }
}
