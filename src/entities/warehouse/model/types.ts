export type WarehouseType = 'shelves' | 'boxes'
export type SyncStatus = 'local' | 'synced' | 'conflict'

export interface Warehouse {
  id: string
  name: string
  type: WarehouseType
  createdAt: string
  updatedAt: string
  syncStatus: SyncStatus
}

export interface CreateWarehouseDto {
  name: string
  type: WarehouseType
  zoneNames?: string[]
}

export const WAREHOUSE_TYPE_LABELS: Record<WarehouseType, string> = {
  shelves: 'Стеллажи',
  boxes: 'Коробки',
}
