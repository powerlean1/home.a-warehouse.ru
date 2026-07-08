import type { Cell } from '@/entities/cell'
import type { Box, Shelf } from '@/entities/container'
import type { Item } from '@/entities/item'
import type { Warehouse } from '@/entities/warehouse'
import type { Zone } from '@/entities/zone'
import type { WarehouseExportData } from './types'

export interface BackupPhotoEntry {
  id: string
  mimeType: string
  dataBase64: string
  createdAt: string
}

export interface WarehouseBackupData extends WarehouseExportData {
  photos: BackupPhotoEntry[]
}

export interface PlainWarehouseBackupV1 {
  format: 'askald-warehouse-backup'
  version: 1
  exportedAt: string
  data: WarehouseBackupData
}

export function isPlainWarehouseBackupV1(value: unknown): value is PlainWarehouseBackupV1 {
  if (!value || typeof value !== 'object') return false
  const record = value as Partial<PlainWarehouseBackupV1>
  if (record.format !== 'askald-warehouse-backup' || record.version !== 1) return false
  if (typeof record.exportedAt !== 'string' || !record.data || typeof record.data !== 'object') {
    return false
  }

  const data = record.data as Partial<WarehouseBackupData>
  return (
    !!data.warehouse &&
    Array.isArray(data.zones) &&
    Array.isArray(data.items)
  )
}

export function validateWarehouseBackupData(data: WarehouseBackupData): void {
  if (!data.warehouse?.id || !data.warehouse.name) {
    throw new Error('Некорректная структура backup: отсутствует склад')
  }

  const requiredArrays: Array<keyof WarehouseBackupData> = ['zones', 'shelves', 'boxes', 'cells', 'items', 'photos']
  for (const key of requiredArrays) {
    if (!Array.isArray(data[key])) {
      throw new Error(`Некорректная структура backup: ${key}`)
    }
  }
}

export type { Warehouse, Zone, Shelf, Box, Cell, Item }
