import { getItemParameters } from '@/entities/item'
import type { WarehouseExportRow } from '@/features/warehouse-export/lib/types'
import type { ExportColumn } from '../model/types'
import {
  COLUMN_ARTICLE,
  COLUMN_NAME,
  COLUMN_PHOTO,
  getParameterColumns,
  isBaseColumnId,
  isParamColumnId,
} from './columns'

function formatQuantity(quantity: string, unit: string): string {
  if (!quantity) return ''
  return unit ? `${quantity} ${unit}` : quantity
}

export function resolveExportCellValue(
  column: ExportColumn,
  row: WarehouseExportRow,
  columns: ExportColumn[],
): string {
  const parameters = row.itemParameters ?? ['', '', '']
  const columnId = column.id

  switch (columnId) {
    case COLUMN_PHOTO:
      return row.itemPhoto
    case COLUMN_NAME:
      return row.itemName
    case COLUMN_ARTICLE:
      return row.itemArticle
    case 'quantity':
      return formatQuantity(row.itemQuantity, row.itemUnit)
    default:
      if (isParamColumnId(columnId)) {
        const index = Number(columnId.split(':')[1]) - 1
        return parameters[index] ?? ''
      }

      if (!isBaseColumnId(columnId)) {
        const paramIndex = getParameterColumns(columns).findIndex((item) => item.id === columnId)
        if (paramIndex >= 0) {
          return parameters[paramIndex] ?? ''
        }
      }

      return ''
  }
}

export function buildTemplateExcelRows(
  rows: WarehouseExportRow[],
  columns: ExportColumn[],
): Array<Record<string, string>> {
  return rows.map((row) =>
    Object.fromEntries(
      columns.map((column) => [column.label, resolveExportCellValue(column, row, columns)]),
    ),
  )
}

export function parseItemParametersFromTags(tags?: string[]): [string, string, string] {
  return getItemParameters(tags)
}
