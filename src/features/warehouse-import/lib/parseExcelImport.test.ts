import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'

import { BASE_EXPORT_COLUMNS } from '@/features/export-template'
import { mapHeadersToTemplate, parseExcelImportFile } from './parseExcelImport'

function buildWorkbookFile(rows: unknown[][]): File {
  const worksheet = XLSX.utils.aoa_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Импорт')
  const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' })

  return new File([buffer], 'import.xlsx', {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

describe('parseExcelImportFile', () => {
  it('maps cyrillic headers from active template', async () => {
    const file = buildWorkbookFile([
      ['Фото', 'Наименование', 'Артикул', 'Марка'],
      ['', 'Куртка зимняя серая', '256787893', 'Nike'],
    ])

    const items = await parseExcelImportFile(file, [
      ...BASE_EXPORT_COLUMNS,
      { id: 'param:1', label: 'Марка' },
    ])

    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({
      name: 'Куртка зимняя серая',
      article: '256787893',
      parameters: ['Nike', '', ''],
    })
  })

  it('supports english header aliases', () => {
    const map = mapHeadersToTemplate(['Photo', 'Name', 'Article'], BASE_EXPORT_COLUMNS)

    expect(map.get('photo')).toBe(0)
    expect(map.get('name')).toBe(1)
    expect(map.get('article')).toBe(2)
  })
})
