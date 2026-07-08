import * as XLSX from 'xlsx'

import {
  COLUMN_ARTICLE,
  COLUMN_NAME,
  COLUMN_PHOTO,
  isParamColumnId,
  type ExportColumn,
} from '@/features/export-template'
import type { ImportedItemDraft } from '../model/types'

const COLUMN_ALIASES: Record<string, string[]> = {
  [COLUMN_PHOTO]: ['фото', 'photo', 'image', 'изображение', 'ссылка на фото', 'ссылка'],
  [COLUMN_NAME]: [
    'наименование',
    'название',
    'name',
    'item',
    'item name',
    'товар',
    'наименование товара',
  ],
  [COLUMN_ARTICLE]: ['артикул', 'article', 'sku', 'код', 'артикул товара'],
  quantity: ['кол-во', 'количество', 'quantity', 'qty', 'count', 'amount'],
}

function normalizeHeaderLabel(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

function parseQuantity(value: unknown): number {
  const raw = cellToString(value).replace(',', '.')
  if (!raw) return 1

  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
}

export function mapHeadersToTemplate(
  headers: string[],
  templateColumns: ExportColumn[],
): Map<string, number> {
  const normalizedHeaders = headers.map(normalizeHeaderLabel)
  const columnIndexById = new Map<string, number>()
  const usedIndexes = new Set<number>()

  for (const column of templateColumns) {
    const candidates = new Set<string>([normalizeHeaderLabel(column.label)])

    if (COLUMN_ALIASES[column.id]) {
      for (const alias of COLUMN_ALIASES[column.id]) {
        candidates.add(normalizeHeaderLabel(alias))
      }
    }

    const index = normalizedHeaders.findIndex(
      (header, headerIndex) => !usedIndexes.has(headerIndex) && candidates.has(header),
    )

    if (index >= 0) {
      columnIndexById.set(column.id, index)
      usedIndexes.add(index)
    }
  }

  for (const column of templateColumns) {
    if (!isParamColumnId(column.id) || columnIndexById.has(column.id)) continue

    const label = normalizeHeaderLabel(column.label)
    const index = normalizedHeaders.findIndex(
      (header, headerIndex) => !usedIndexes.has(headerIndex) && header === label,
    )

    if (index >= 0) {
      columnIndexById.set(column.id, index)
      usedIndexes.add(index)
    }
  }

  const quantityIndex = normalizedHeaders.findIndex(
    (header, headerIndex) =>
      !usedIndexes.has(headerIndex) && COLUMN_ALIASES.quantity.includes(header),
  )
  if (quantityIndex >= 0) {
    columnIndexById.set('quantity', quantityIndex)
  }

  return columnIndexById
}

function readRowValue(row: unknown[], index: number | undefined): string {
  if (index === undefined) return ''
  return cellToString(row[index])
}

function parseImportedRow(
  row: unknown[],
  columnIndexById: Map<string, number>,
): Omit<ImportedItemDraft, 'id'> {
  const parameters: [string, string, string] = ['', '', '']

  for (let index = 0; index < 3; index += 1) {
    const paramId = `param:${index + 1}`
    parameters[index] = readRowValue(row, columnIndexById.get(paramId))
  }

  return {
    name: readRowValue(row, columnIndexById.get(COLUMN_NAME)),
    article: readRowValue(row, columnIndexById.get(COLUMN_ARTICLE)),
    photo: readRowValue(row, columnIndexById.get(COLUMN_PHOTO)),
    parameters,
    quantity: parseQuantity(row[columnIndexById.get('quantity') ?? -1]),
  }
}

function isExcelFile(file: File): boolean {
  const extension = file.name.split('.').pop()?.toLowerCase()
  return extension === 'xlsx' || extension === 'xls' || extension === 'csv'
}

export async function parseExcelImportFile(
  file: File,
  templateColumns: ExportColumn[],
): Promise<ImportedItemDraft[]> {
  if (!isExcelFile(file)) {
    throw new Error('Поддерживаются только файлы Excel (.xlsx, .xls) и CSV')
  }

  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, {
    type: 'array',
    codepage: 65001,
    raw: false,
  })
  const sheetName = workbook.SheetNames[0]

  if (!sheetName) {
    throw new Error('Файл пуст')
  }

  const sheet = workbook.Sheets[sheetName]
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: false,
  })

  if (matrix.length < 2) {
    throw new Error('В файле нет данных для импорта')
  }

  const headers = (matrix[0] ?? []).map((cell) => cellToString(cell))
  const columnIndexById = mapHeadersToTemplate(headers, templateColumns)

  if (!columnIndexById.has(COLUMN_NAME)) {
    throw new Error('Не найдена колонка «Наименование» по текущему шаблону')
  }

  const items: ImportedItemDraft[] = []

  for (let rowIndex = 1; rowIndex < matrix.length; rowIndex += 1) {
    const row = matrix[rowIndex] ?? []
    if (!row.some((cell) => cellToString(cell))) continue

    const parsed = parseImportedRow(row, columnIndexById)
    if (!parsed.name) continue

    items.push({
      ...parsed,
      id: crypto.randomUUID(),
    })
  }

  if (items.length === 0) {
    throw new Error('Не найдено товаров для импорта')
  }

  return items
}
