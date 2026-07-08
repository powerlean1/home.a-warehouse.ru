import { getItemParameters } from '@/entities/item'
import { db } from '@/shared/api/local/db'
import { WAREHOUSE_TYPE_LABELS } from '@/entities/warehouse'
import type { WarehouseExportData, WarehouseExportRow } from './types'

export async function collectWarehouseExportData(
  warehouseId: string,
): Promise<WarehouseExportData | null> {
  const warehouse = await db.warehouses.get(warehouseId)
  if (!warehouse) return null

  const zones = await db.zones.where('warehouseId').equals(warehouseId).sortBy('order')
  const zoneIds = zones.map((zone) => zone.id)

  let shelves: WarehouseExportData['shelves'] = []
  let boxes: WarehouseExportData['boxes'] = []

  if (zoneIds.length) {
    if (warehouse.type === 'shelves') {
      shelves = await db.shelves.where('zoneId').anyOf(zoneIds).toArray()
      shelves.sort((a, b) => {
        const zoneOrderDiff = zones.findIndex((z) => z.id === a.zoneId) - zones.findIndex((z) => z.id === b.zoneId)
        return zoneOrderDiff !== 0 ? zoneOrderDiff : a.order - b.order
      })
    } else {
      boxes = await db.boxes.where('zoneId').anyOf(zoneIds).toArray()
      boxes.sort((a, b) => {
        const zoneOrderDiff = zones.findIndex((z) => z.id === a.zoneId) - zones.findIndex((z) => z.id === b.zoneId)
        return zoneOrderDiff !== 0 ? zoneOrderDiff : a.order - b.order
      })
    }
  }

  const shelfIds = shelves.map((shelf) => shelf.id)
  const cells = shelfIds.length
    ? await db.cells.where('shelfId').anyOf(shelfIds).toArray()
    : []

  const parentIds = [...shelfIds, ...boxes.map((box) => box.id)]
  const items = parentIds.length
    ? await db.items.where('parentId').anyOf(parentIds).toArray()
    : []

  return { warehouse, zones, shelves, boxes, cells, items }
}

function emptyItemFields(): Pick<
  WarehouseExportRow,
  | 'itemId'
  | 'itemName'
  | 'itemArticle'
  | 'itemQuantity'
  | 'itemUnit'
  | 'itemPhoto'
  | 'itemNotes'
  | 'itemTags'
  | 'itemParameters'
  | 'itemLowStockThreshold'
  | 'itemUpdatedAt'
> {
  return {
    itemId: '',
    itemName: '',
    itemArticle: '',
    itemQuantity: '',
    itemUnit: '',
    itemPhoto: '',
    itemNotes: '',
    itemTags: '',
    itemParameters: ['', '', ''],
    itemLowStockThreshold: '',
    itemUpdatedAt: '',
  }
}

export function buildExportRows(
  data: WarehouseExportData,
  photoByRef?: Map<string, string>,
): WarehouseExportRow[] {
  const { warehouse, zones, shelves, boxes, cells, items } = data
  const warehouseTypeLabel = WAREHOUSE_TYPE_LABELS[warehouse.type]
  const zoneById = new Map(zones.map((zone) => [zone.id, zone]))
  const cellById = new Map(cells.map((cell) => [cell.id, cell]))
  const itemsByParentId = new Map<string, typeof items>()

  for (const item of items) {
    const group = itemsByParentId.get(item.parentId) ?? []
    group.push(item)
    itemsByParentId.set(item.parentId, group)
  }

  const rows: WarehouseExportRow[] = []

  const pushRow = (
    zone: (typeof zones)[number] | undefined,
    container: (typeof shelves)[number] | (typeof boxes)[number],
    containerType: 'shelf' | 'box',
    cell: (typeof cells)[number] | undefined,
    item: (typeof items)[number] | undefined,
  ) => {
    rows.push({
      warehouseId: warehouse.id,
      warehouseName: warehouse.name,
      warehouseType: warehouseTypeLabel,
      warehouseCreatedAt: warehouse.createdAt,
      zoneId: zone?.id ?? '',
      zoneName: zone?.name ?? '',
      zoneOrder: zone?.order ?? 0,
      containerId: container.id,
      containerName: container.name,
      containerType: containerType === 'shelf' ? 'Стеллаж' : 'Коробка',
      containerLabel: containerType === 'box' ? (container as (typeof boxes)[number]).label ?? '' : '',
      containerOrder: container.order,
      cellId: cell?.id ?? item?.cellId ?? '',
      cellName: cell?.name ?? (item?.cellId ? (cellById.get(item.cellId)?.name ?? '') : ''),
      itemId: item?.id ?? '',
      itemName: item?.name ?? '',
      itemArticle: item?.article ?? '',
      itemQuantity: item ? String(item.quantity) : '',
      itemUnit: item?.unit ?? '',
      itemPhoto: item?.photo
        ? (photoByRef?.get(item.photo) ?? (photoByRef ? '' : item.photo))
        : '',
      itemNotes: item?.notes ?? '',
      itemTags: item?.tags?.join('; ') ?? '',
      itemParameters: item ? getItemParameters(item.tags) : ['', '', ''],
      itemLowStockThreshold:
        item?.lowStockThreshold !== undefined ? String(item.lowStockThreshold) : '',
      itemUpdatedAt: item?.updatedAt ?? '',
    })
  }

  if (warehouse.type === 'shelves') {
    for (const shelf of shelves) {
      const zone = zoneById.get(shelf.zoneId)
      const shelfItems = itemsByParentId.get(shelf.id) ?? []
      const shelfCells = cells.filter((cell) => cell.shelfId === shelf.id)

      if (shelfItems.length === 0) {
        pushRow(zone, shelf, 'shelf', undefined, undefined)
        continue
      }

      for (const item of shelfItems) {
        const cell = item.cellId ? cellById.get(item.cellId) : undefined
        pushRow(zone, shelf, 'shelf', cell, item)
      }

      for (const cell of shelfCells) {
        const hasItemInCell = shelfItems.some((item) => item.cellId === cell.id)
        if (!hasItemInCell) {
          pushRow(zone, shelf, 'shelf', cell, undefined)
        }
      }
    }
  } else {
    for (const box of boxes) {
      const zone = zoneById.get(box.zoneId)
      const boxItems = itemsByParentId.get(box.id) ?? []

      if (boxItems.length === 0) {
        pushRow(zone, box, 'box', undefined, undefined)
        continue
      }

      for (const item of boxItems) {
        pushRow(zone, box, 'box', undefined, item)
      }
    }
  }

  if (zones.length === 0) {
    rows.push({
      warehouseId: warehouse.id,
      warehouseName: warehouse.name,
      warehouseType: warehouseTypeLabel,
      warehouseCreatedAt: warehouse.createdAt,
      zoneId: '',
      zoneName: '',
      zoneOrder: 0,
      containerId: '',
      containerName: '',
      containerType: '',
      containerLabel: '',
      containerOrder: 0,
      cellId: '',
      cellName: '',
      ...emptyItemFields(),
    })
  }

  return rows
}
