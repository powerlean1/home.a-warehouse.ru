import type { SyncStatus } from '@/entities/warehouse'

export interface Zone {
  id: string
  warehouseId: string
  name: string
  order: number
  updatedAt: string
  syncStatus: SyncStatus
}

export interface CreateZoneDto {
  warehouseId: string
  name: string
}
