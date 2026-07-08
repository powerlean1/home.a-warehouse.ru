import { describe, expect, it } from 'vitest'
import { buildExportRows } from './collectWarehouseExportData'
import { buildExcelRows } from './buildExcelRows'
import { formatStorageType } from './formatStorageType'
import type { WarehouseExportData } from './types'

const baseData: WarehouseExportData = {
  warehouse: {
    id: 'wh-1',
    name: 'Домашний склад',
    type: 'boxes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    syncStatus: 'local',
  },
  zones: [
    {
      id: 'zone-1',
      warehouseId: 'wh-1',
      name: 'Гостиная',
      order: 0,
      updatedAt: '2026-01-01T00:00:00.000Z',
      syncStatus: 'local',
    },
  ],
  shelves: [],
  boxes: [
    {
      id: 'box-1',
      zoneId: 'zone-1',
      name: 'Коробка С-1',
      label: 'Winter',
      order: 0,
      updatedAt: '2026-01-01T00:00:00.000Z',
      syncStatus: 'local',
    },
  ],
  cells: [],
  items: [
    {
      id: 'item-1',
      parentId: 'box-1',
      parentType: 'box',
      name: 'Куртка',
      article: 'JK-01',
      quantity: 2,
      unit: 'шт',
      photo: 'photo-1',
      updatedAt: '2026-01-02T00:00:00.000Z',
      syncStatus: 'local',
    },
  ],
}

describe('formatStorageType', () => {
  it('keeps names that already include the prefix', () => {
    expect(formatStorageType('shelf', 'Стеллаж С-1')).toBe('Стеллаж С-1')
    expect(formatStorageType('box', 'Коробка С-2')).toBe('Коробка С-2')
  })

  it('adds prefix for custom names', () => {
    expect(formatStorageType('shelf', 'С-3')).toBe('Стеллаж С-3')
    expect(formatStorageType('box', 'Зима')).toBe('Коробка Зима')
  })
})

describe('buildExcelRows', () => {
  it('maps export rows to the 8 Excel columns', () => {
    const exportRows = buildExportRows(baseData)
    const photoUrlByRef = new Map([
      ['photo-1', 'https://app.test/export/photos/token-1'],
    ])
    const excelRows = buildExcelRows(exportRows, photoUrlByRef)

    expect(excelRows).toHaveLength(1)
    expect(excelRows[0]).toEqual({
      warehouseName: 'Домашний склад',
      zoneName: 'Гостиная',
      storageType: 'Коробка С-1',
      cellName: '',
      itemName: 'Куртка',
      itemArticle: 'JK-01',
      itemQuantity: '2 шт',
      itemPhoto: 'https://app.test/export/photos/token-1',
    })
  })

  it('includes empty container rows', () => {
    const exportRows = buildExportRows({ ...baseData, items: [] })
    const excelRows = buildExcelRows(exportRows)

    expect(excelRows).toHaveLength(1)
    expect(excelRows[0]).toMatchObject({
      warehouseName: 'Домашний склад',
      zoneName: 'Гостиная',
      storageType: 'Коробка С-1',
      itemName: '',
      itemPhoto: '',
    })
  })
})
