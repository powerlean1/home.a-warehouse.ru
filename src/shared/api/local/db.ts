import Dexie, { type EntityTable } from 'dexie'
import type { ExportPhotoToken } from '@/entities/export-photo-token/model/types'
import type { Cell } from '@/entities/cell'
import type { Box, Shelf } from '@/entities/container'
import type { Item } from '@/entities/item'
import type { ItemPhoto } from '@/entities/photo'
import type { Warehouse } from '@/entities/warehouse'
import type { Zone } from '@/entities/zone'

export interface AskaldDB {
  warehouses: EntityTable<Warehouse, 'id'>
  zones: EntityTable<Zone, 'id'>
  shelves: EntityTable<Shelf, 'id'>
  boxes: EntityTable<Box, 'id'>
  cells: EntityTable<Cell, 'id'>
  items: EntityTable<Item, 'id'>
  photos: EntityTable<ItemPhoto, 'id'>
  exportPhotoTokens: EntityTable<ExportPhotoToken, 'token'>
}

export const db = new Dexie('AskaldHomeDB') as Dexie & AskaldDB

db.version(1).stores({
  warehouses: 'id, type, updatedAt, createdAt',
  zones: 'id, warehouseId, order',
  shelves: 'id, zoneId, order',
  boxes: 'id, zoneId, order',
  items: 'id, parentId, parentType, updatedAt',
})

db.version(2).stores({
  warehouses: 'id, type, updatedAt, createdAt',
  zones: 'id, warehouseId, order',
  shelves: 'id, zoneId, order',
  boxes: 'id, zoneId, order',
  cells: 'id, shelfId, order',
  items: 'id, parentId, parentType, cellId, updatedAt',
})

db.version(3).stores({
  warehouses: 'id, type, updatedAt, createdAt',
  zones: 'id, warehouseId, order',
  shelves: 'id, zoneId, order',
  boxes: 'id, zoneId, order',
  cells: 'id, shelfId, order',
  items: 'id, parentId, parentType, cellId, updatedAt',
  photos: 'id, createdAt',
})

db.version(4).stores({
  warehouses: 'id, type, updatedAt, createdAt',
  zones: 'id, warehouseId, order',
  shelves: 'id, zoneId, order',
  boxes: 'id, zoneId, order',
  cells: 'id, shelfId, order',
  items: 'id, parentId, parentType, cellId, updatedAt',
  photos: 'id, createdAt',
}).upgrade(async (tx) => {
  const zones = await tx.table('zones').toArray()
  const zoneById = new Map(zones.map((zone: { id: string; warehouseId: string }) => [zone.id, zone]))

  const shelves = await tx.table('shelves').toArray()
  for (const shelf of shelves) {
    if (shelf.qrCode) continue

    const zone = zoneById.get(shelf.zoneId)
    if (!zone) continue

    shelf.qrCode = `/warehouses/${zone.warehouseId}/containers/${shelf.id}`
    await tx.table('shelves').put(shelf)
  }

  const boxes = await tx.table('boxes').toArray()
  for (const box of boxes) {
    if (box.qrCode) continue

    const zone = zoneById.get(box.zoneId)
    if (!zone) continue

    box.qrCode = `/warehouses/${zone.warehouseId}/containers/${box.id}`
    await tx.table('boxes').put(box)
  }
})

db.version(5).stores({
  warehouses: 'id, type, updatedAt, createdAt',
  zones: 'id, warehouseId, order',
  shelves: 'id, zoneId, order',
  boxes: 'id, zoneId, order',
  cells: 'id, shelfId, order',
  items: 'id, parentId, parentType, cellId, updatedAt',
  photos: 'id, createdAt',
  exportPhotoTokens: 'token, sessionId, expiresAt, createdAt',
})
