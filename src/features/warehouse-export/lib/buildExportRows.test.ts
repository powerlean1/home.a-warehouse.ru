import { describe, expect, it } from 'vitest'
import { buildExportRows } from './collectWarehouseExportData'
import type { WarehouseExportData } from './types'

const baseData: WarehouseExportData = {
  warehouse: {
    id: 'wh-1',
    name: 'Test Warehouse',
    type: 'boxes',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    syncStatus: 'local',
  },
  zones: [
    {
      id: 'zone-1',
      warehouseId: 'wh-1',
      name: 'Zone A',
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
      name: 'Box 1',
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
      name: 'Jacket',
      quantity: 2,
      updatedAt: '2026-01-02T00:00:00.000Z',
      syncStatus: 'local',
    },
  ],
}

describe('buildExportRows', () => {
  it('builds rows for box warehouse with items', () => {
    const rows = buildExportRows(baseData)

    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      warehouseName: 'Test Warehouse',
      zoneName: 'Zone A',
      containerName: 'Box 1',
      containerLabel: 'Winter',
      itemName: 'Jacket',
      itemQuantity: '2',
    })
  })

  it('includes empty container row when no items exist', () => {
    const rows = buildExportRows({
      ...baseData,
      items: [],
    })

    expect(rows).toHaveLength(1)
    expect(rows[0].itemName).toBe('')
    expect(rows[0].containerName).toBe('Box 1')
  })

  it('uses resolved photo data in export rows', () => {
    const photoDataUrl = 'data:image/png;base64,abc'
    const rows = buildExportRows(
      {
        ...baseData,
        items: [{ ...baseData.items[0], photo: 'photo-1' }],
      },
      new Map([['photo-1', photoDataUrl]]),
    )

    expect(rows[0].itemPhoto).toBe(photoDataUrl)
  })

  it('leaves photo empty when resolver has no match', () => {
    const rows = buildExportRows(
      {
        ...baseData,
        items: [{ ...baseData.items[0], photo: 'photo-1' }],
      },
      new Map(),
    )

    expect(rows[0].itemPhoto).toBe('')
  })
})
