export const SYNCED = 'synced' as const

export function mapWarehouse(row: {
  id: string
  name: string
  type: 'shelves' | 'boxes'
  createdAt: string
  updatedAt: string
}) {
  return { ...row, syncStatus: SYNCED }
}

export function mapZone(row: {
  id: string
  warehouseId: string
  name: string
  order: number
  updatedAt: string
}) {
  return { ...row, syncStatus: SYNCED }
}

export function mapShelf(row: {
  id: string
  zoneId: string
  name: string
  qrCode: string | null
  unassignedLabel: string | null
  order: number
  updatedAt: string
}) {
  return {
    id: row.id,
    zoneId: row.zoneId,
    name: row.name,
    qrCode: row.qrCode ?? undefined,
    unassignedLabel: row.unassignedLabel ?? undefined,
    order: row.order,
    updatedAt: row.updatedAt,
    syncStatus: SYNCED,
  }
}

export function mapBox(row: {
  id: string
  zoneId: string
  name: string
  qrCode: string | null
  label: string | null
  order: number
  updatedAt: string
}) {
  return {
    id: row.id,
    zoneId: row.zoneId,
    name: row.name,
    qrCode: row.qrCode ?? undefined,
    label: row.label ?? undefined,
    order: row.order,
    updatedAt: row.updatedAt,
    syncStatus: SYNCED,
  }
}

export function mapCell(row: {
  id: string
  shelfId: string
  name: string
  order: number
  updatedAt: string
}) {
  return { ...row, syncStatus: SYNCED }
}

export function mapItem(row: {
  id: string
  parentId: string
  parentType: 'shelf' | 'box'
  cellId: string | null
  name: string
  article: string | null
  quantity: number
  unit: string | null
  photo: string | null
  notes: string | null
  tags: string[] | null
  lowStockThreshold: number | null
  updatedAt: string
}) {
  return {
    id: row.id,
    parentId: row.parentId,
    parentType: row.parentType,
    cellId: row.cellId ?? undefined,
    name: row.name,
    article: row.article ?? undefined,
    quantity: row.quantity,
    unit: row.unit ?? undefined,
    photo: row.photo ?? undefined,
    notes: row.notes ?? undefined,
    tags: row.tags ?? undefined,
    lowStockThreshold: row.lowStockThreshold ?? undefined,
    updatedAt: row.updatedAt,
    syncStatus: SYNCED,
  }
}
