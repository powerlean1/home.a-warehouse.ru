import type { ExportColumn } from '../model/types'

export const DEFAULT_EXPORT_TEMPLATE_ID = 'default'

export const COLUMN_PHOTO = 'photo'
export const COLUMN_NAME = 'name'
export const COLUMN_ARTICLE = 'article'

export const BASE_EXPORT_COLUMNS: ExportColumn[] = [
  { id: COLUMN_PHOTO, label: 'Фото' },
  { id: COLUMN_NAME, label: 'Наименование' },
  { id: COLUMN_ARTICLE, label: 'Артикул' },
]

export function paramColumnId(index: number): string {
  return `param:${index + 1}`
}

export function isParamColumnId(columnId: string): boolean {
  return /^param:[123]$/.test(columnId)
}

export function isBaseColumnId(columnId: string): boolean {
  return (
    columnId === COLUMN_PHOTO || columnId === COLUMN_NAME || columnId === COLUMN_ARTICLE
  )
}

export function getParameterColumns(columns: ExportColumn[]): ExportColumn[] {
  return columns.filter((column) => !isBaseColumnId(column.id)).slice(0, 3)
}

export function normalizeTemplateColumns(columns: ExportColumn[]): ExportColumn[] {
  let paramIndex = 0

  return columns.map((column) => {
    if (isBaseColumnId(column.id)) {
      return { ...column }
    }

    if (paramIndex >= 3) {
      return { ...column }
    }

    const normalized = {
      id: paramColumnId(paramIndex),
      label: column.label,
    }
    paramIndex += 1
    return normalized
  })
}

export function buildFrozenStandardColumns(paramLabels: string[]): ExportColumn[] {
  return [
    ...BASE_EXPORT_COLUMNS.map((column) => ({ ...column })),
    ...paramLabels.map((label, index) => ({
      id: paramColumnId(index),
      label: label.trim() || `Параметр ${index + 1}`,
    })),
  ]
}

export function columnsEqual(left: ExportColumn[], right: ExportColumn[]): boolean {
  if (left.length !== right.length) return false

  return left.every(
    (column, index) =>
      column.id === right[index]?.id && column.label === right[index]?.label,
  )
}

export function cloneColumns(columns: ExportColumn[]): ExportColumn[] {
  return columns.map((column) => ({ ...column }))
}
