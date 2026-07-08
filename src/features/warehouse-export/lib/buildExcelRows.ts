import { formatStorageType } from './formatStorageType'
import type { WarehouseExcelRow, WarehouseExportRow } from './types'

function formatQuantity(quantity: string, unit: string): string {
  if (!quantity) return ''
  return unit ? `${quantity} ${unit}` : quantity
}

function resolveStorageType(row: WarehouseExportRow): string {
  if (!row.containerId) return ''
  const type = row.containerType === 'Стеллаж' ? 'shelf' : 'box'
  return formatStorageType(type, row.containerName)
}

export function buildExcelRows(
  rows: WarehouseExportRow[],
  photoUrlByRef?: Map<string, string>,
): WarehouseExcelRow[] {
  return rows.map((row) => ({
    warehouseName: row.warehouseName,
    zoneName: row.zoneName,
    storageType: resolveStorageType(row),
    cellName: row.cellName,
    itemName: row.itemName,
    itemArticle: row.itemArticle,
    itemQuantity: formatQuantity(row.itemQuantity, row.itemUnit),
    itemPhoto: row.itemPhoto ? (photoUrlByRef?.get(row.itemPhoto) ?? '') : '',
  }))
}
