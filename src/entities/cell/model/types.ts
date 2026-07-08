import type { SyncStatus } from '@/entities/warehouse'

export interface Cell {
  id: string
  shelfId: string
  name: string
  order: number
  updatedAt: string
  syncStatus: SyncStatus
}

export interface CreateCellDto {
  shelfId: string
  name: string
}
