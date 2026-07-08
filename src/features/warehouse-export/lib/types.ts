import type { Cell } from '@/entities/cell'
import type { Box, Shelf } from '@/entities/container'
import type { Item } from '@/entities/item'
import type { Warehouse } from '@/entities/warehouse'
import type { Zone } from '@/entities/zone'

export interface WarehouseExportData {
  warehouse: Warehouse
  zones: Zone[]
  shelves: Shelf[]
  boxes: Box[]
  cells: Cell[]
  items: Item[]
}

export interface WarehouseExportRow {
  warehouseId: string
  warehouseName: string
  warehouseType: string
  warehouseCreatedAt: string
  zoneId: string
  zoneName: string
  zoneOrder: number
  containerId: string
  containerName: string
  containerType: string
  containerLabel: string
  containerOrder: number
  cellId: string
  cellName: string
  itemId: string
  itemName: string
  itemArticle: string
  itemQuantity: string
  itemUnit: string
  itemPhoto: string
  itemNotes: string
  itemTags: string
  itemParameters: [string, string, string]
  itemLowStockThreshold: string
  itemUpdatedAt: string
}

export interface WarehouseExcelRow {
  warehouseName: string
  zoneName: string
  storageType: string
  cellName: string
  itemName: string
  itemArticle: string
  itemQuantity: string
  itemPhoto: string
}

export const EXCEL_HEADER_KEYS: (keyof WarehouseExcelRow)[] = [
  'warehouseName',
  'zoneName',
  'storageType',
  'cellName',
  'itemName',
  'itemArticle',
  'itemQuantity',
  'itemPhoto',
]

export const EXCEL_HEADER_LABELS: Record<keyof WarehouseExcelRow, string> = {
  warehouseName: 'Название склада',
  zoneName: 'Зоны',
  storageType: 'Тип хранения',
  cellName: 'Ячейка',
  itemName: 'Название товара',
  itemArticle: 'Артикул',
  itemQuantity: 'Кол-во',
  itemPhoto: 'Фото',
}
