import type { CreateWarehouseDto, Warehouse } from '@/entities/warehouse'
import type { CreateZoneDto, Zone } from '@/entities/zone'
import type { Box, CreateBoxDto, CreateShelfDto, Shelf } from '@/entities/container'
import type { ContainerType } from '@/entities/container'
import type { CreateCellDto, Cell } from '@/entities/cell'
import type { CreateItemDto, Item, UpdateItemDto } from '@/entities/item'
import { buildContainerQrPath } from '@/features/warehouse-qr/lib/containerQrUrl'
import { collectWarehouseExportData } from '@/features/warehouse-export/lib/collectWarehouseExportData'
import type { WarehouseExportData } from '@/features/warehouse-export/lib/types'
import { deleteItemPhoto } from '@/shared/api/local/photoService'
import { generateId, nowIso } from '@/shared/lib/id'
import { db } from '@/shared/api/local/db'
import { sanitizeArticle, sanitizeName, sanitizeNotes, sanitizeTags } from '@/shared/security/validateText'
import type {
  ICellRepository,
  IContainerRepository,
  IItemRepository,
  IWarehouseRepository,
  IZoneRepository,
  WarehouseStats,
} from '@/shared/api/repositories/types'

export class LocalWarehouseRepository implements IWarehouseRepository {
  async getAll(): Promise<Warehouse[]> {
    return db.warehouses.orderBy('createdAt').reverse().toArray()
  }

  async getById(id: string): Promise<Warehouse | undefined> {
    return db.warehouses.get(id)
  }

  async create(dto: CreateWarehouseDto): Promise<Warehouse> {
    const now = nowIso()
    const warehouse: Warehouse = {
      id: generateId(),
      name: sanitizeName(dto.name),
      type: dto.type,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'local',
    }

    await db.transaction('rw', [db.warehouses, db.zones], async () => {
      await db.warehouses.add(warehouse)

      if (dto.zoneNames?.length) {
        const zones: Zone[] = dto.zoneNames.map((name, index) => ({
          id: generateId(),
          warehouseId: warehouse.id,
          name: sanitizeName(name),
          order: index,
          updatedAt: now,
          syncStatus: 'local',
        }))
        await db.zones.bulkAdd(zones)
      }
    })

    return warehouse
  }

  async update(id: string, data: Partial<Pick<Warehouse, 'name'>>): Promise<Warehouse> {
    const existing = await db.warehouses.get(id)
    if (!existing) throw new Error('Warehouse not found')

    const updated: Warehouse = {
      ...existing,
      ...data,
      ...(data.name !== undefined ? { name: sanitizeName(data.name) } : {}),
      updatedAt: nowIso(),
      syncStatus: 'local',
    }
    await db.warehouses.put(updated)
    return updated
  }

  async delete(id: string): Promise<void> {
    const zones = await db.zones.where('warehouseId').equals(id).toArray()
    const zoneIds = zones.map((z) => z.id)

    const shelves = zoneIds.length
      ? await db.shelves.where('zoneId').anyOf(zoneIds).toArray()
      : []
    const boxes = zoneIds.length ? await db.boxes.where('zoneId').anyOf(zoneIds).toArray() : []

    const parentIds = [...shelves.map((s) => s.id), ...boxes.map((b) => b.id)]
    const items = parentIds.length
      ? await db.items.where('parentId').anyOf(parentIds).toArray()
      : []

    await db.transaction('rw', [db.warehouses, db.zones, db.shelves, db.boxes, db.cells, db.items, db.photos], async () => {
      for (const item of items) {
        if (item.photo) await deleteItemPhoto(item.photo)
      }
      await db.items.bulkDelete(items.map((i) => i.id))
      await db.cells.bulkDelete(
        shelves.length
          ? (await db.cells.where('shelfId').anyOf(shelves.map((s) => s.id)).toArray()).map((c) => c.id)
          : [],
      )
      await db.shelves.bulkDelete(shelves.map((s) => s.id))
      await db.boxes.bulkDelete(boxes.map((b) => b.id))
      await db.zones.bulkDelete(zoneIds)
      await db.warehouses.delete(id)
    })
  }

  async getStats(warehouseId: string): Promise<WarehouseStats> {
    const warehouse = await db.warehouses.get(warehouseId)
    if (!warehouse) {
      return { totalItems: 0, totalZones: 0, totalContainers: 0, lowStockCount: 0 }
    }

    const zones = await db.zones.where('warehouseId').equals(warehouseId).toArray()
    const zoneIds = zones.map((z) => z.id)

    let containers: { id: string }[] = []
    if (zoneIds.length) {
      if (warehouse.type === 'shelves') {
        containers = await db.shelves.where('zoneId').anyOf(zoneIds).toArray()
      } else {
        containers = await db.boxes.where('zoneId').anyOf(zoneIds).toArray()
      }
    }

    const parentIds = containers.map((c) => c.id)
    const items = parentIds.length
      ? await db.items.where('parentId').anyOf(parentIds).toArray()
      : []

    const lowStockCount = items.filter(
      (item) => item.lowStockThreshold !== undefined && item.quantity <= item.lowStockThreshold,
    ).length

    return {
      totalItems: items.length,
      totalZones: zones.length,
      totalContainers: containers.length,
      lowStockCount,
    }
  }

  async exportData(warehouseId: string): Promise<WarehouseExportData | null> {
    return collectWarehouseExportData(warehouseId)
  }
}

export class LocalZoneRepository implements IZoneRepository {
  async getByWarehouse(warehouseId: string): Promise<Zone[]> {
    return db.zones.where('warehouseId').equals(warehouseId).sortBy('order')
  }

  async getById(id: string): Promise<Zone | undefined> {
    return db.zones.get(id)
  }

  async create(dto: CreateZoneDto): Promise<Zone> {
    const existing = await db.zones.where('warehouseId').equals(dto.warehouseId).toArray()
    const now = nowIso()
    const zone: Zone = {
      id: generateId(),
      warehouseId: dto.warehouseId,
      name: sanitizeName(dto.name),
      order: existing.length,
      updatedAt: now,
      syncStatus: 'local',
    }
    await db.zones.add(zone)
    return zone
  }

  async delete(id: string): Promise<void> {
    const shelves = await db.shelves.where('zoneId').equals(id).toArray()
    const boxes = await db.boxes.where('zoneId').equals(id).toArray()
    const parentIds = [...shelves.map((s) => s.id), ...boxes.map((b) => b.id)]
    const items = parentIds.length
      ? await db.items.where('parentId').anyOf(parentIds).toArray()
      : []

    await db.transaction('rw', [db.zones, db.shelves, db.boxes, db.cells, db.items, db.photos], async () => {
      const shelfIds = shelves.map((s) => s.id)
      const cells = shelfIds.length
        ? await db.cells.where('shelfId').anyOf(shelfIds).toArray()
        : []
      for (const item of items) {
        if (item.photo) await deleteItemPhoto(item.photo)
      }
      await db.items.bulkDelete(items.map((i) => i.id))
      await db.cells.bulkDelete(cells.map((c) => c.id))
      await db.shelves.bulkDelete(shelfIds)
      await db.boxes.bulkDelete(boxes.map((b) => b.id))
      await db.zones.delete(id)
    })
  }
}

export class LocalContainerRepository implements IContainerRepository {
  async getShelvesByZone(zoneId: string): Promise<Shelf[]> {
    return db.shelves.where('zoneId').equals(zoneId).sortBy('order')
  }

  async getBoxesByZone(zoneId: string): Promise<Box[]> {
    return db.boxes.where('zoneId').equals(zoneId).sortBy('order')
  }

  async getShelfById(id: string): Promise<Shelf | undefined> {
    return db.shelves.get(id)
  }

  async getBoxById(id: string): Promise<Box | undefined> {
    return db.boxes.get(id)
  }

  async createShelf(dto: CreateShelfDto): Promise<Shelf> {
    const zone = await db.zones.get(dto.zoneId)
    if (!zone) throw new Error('Zone not found')

    const existing = await db.shelves.where('zoneId').equals(dto.zoneId).toArray()
    const now = nowIso()
    const id = generateId()
    const shelf: Shelf = {
      id,
      zoneId: dto.zoneId,
      name: sanitizeName(dto.name),
      order: existing.length,
      updatedAt: now,
      syncStatus: 'local',
      qrCode: buildContainerQrPath(zone.warehouseId, id),
    }
    await db.shelves.add(shelf)
    return shelf
  }

  async createBox(dto: CreateBoxDto): Promise<Box> {
    const zone = await db.zones.get(dto.zoneId)
    if (!zone) throw new Error('Zone not found')

    const existing = await db.boxes.where('zoneId').equals(dto.zoneId).toArray()
    const now = nowIso()
    const id = generateId()
    const box: Box = {
      id,
      zoneId: dto.zoneId,
      name: sanitizeName(dto.name),
      label: dto.label ? sanitizeName(dto.label) : dto.label,
      order: existing.length,
      updatedAt: now,
      syncStatus: 'local',
      qrCode: buildContainerQrPath(zone.warehouseId, id),
    }
    await db.boxes.add(box)
    return box
  }

  async updateShelf(
    id: string,
    data: Partial<Pick<Shelf, 'name' | 'zoneId' | 'unassignedLabel'>>,
  ): Promise<Shelf> {
    const existing = await db.shelves.get(id)
    if (!existing) throw new Error('Shelf not found')

    const updated: Shelf = {
      ...existing,
      ...data,
      ...(data.name !== undefined ? { name: sanitizeName(data.name) } : {}),
      ...(data.unassignedLabel !== undefined
        ? { unassignedLabel: sanitizeName(data.unassignedLabel) }
        : {}),
      updatedAt: nowIso(),
      syncStatus: 'local',
    }
    await db.shelves.put(updated)
    return updated
  }

  async updateBox(
    id: string,
    data: Partial<Pick<Box, 'name' | 'label'>>,
  ): Promise<Box> {
    const existing = await db.boxes.get(id)
    if (!existing) throw new Error('Box not found')

    const updated: Box = {
      ...existing,
      ...data,
      ...(data.name !== undefined ? { name: sanitizeName(data.name) } : {}),
      ...(data.label !== undefined
        ? { label: data.label ? sanitizeName(data.label) : data.label }
        : {}),
      updatedAt: nowIso(),
      syncStatus: 'local',
    }
    await db.boxes.put(updated)
    return updated
  }

  async deleteShelf(id: string): Promise<void> {
    const items = await db.items.where('parentId').equals(id).toArray()
    const cells = await db.cells.where('shelfId').equals(id).toArray()
    await db.transaction('rw', [db.shelves, db.cells, db.items, db.photos], async () => {
      for (const item of items) {
        if (item.photo) await deleteItemPhoto(item.photo)
      }
      await db.items.bulkDelete(items.map((i) => i.id))
      await db.cells.bulkDelete(cells.map((c) => c.id))
      await db.shelves.delete(id)
    })
  }

  async deleteBox(id: string): Promise<void> {
    const items = await db.items.where('parentId').equals(id).toArray()
    await db.transaction('rw', [db.boxes, db.items, db.photos], async () => {
      for (const item of items) {
        if (item.photo) await deleteItemPhoto(item.photo)
      }
      await db.items.bulkDelete(items.map((i) => i.id))
      await db.boxes.delete(id)
    })
  }
}

export class LocalCellRepository implements ICellRepository {
  async getByShelf(shelfId: string): Promise<Cell[]> {
    return db.cells.where('shelfId').equals(shelfId).sortBy('order')
  }

  async getById(id: string): Promise<Cell | undefined> {
    return db.cells.get(id)
  }

  async create(dto: CreateCellDto): Promise<Cell> {
    const existing = await db.cells.where('shelfId').equals(dto.shelfId).toArray()
    const now = nowIso()
    const cell: Cell = {
      id: generateId(),
      shelfId: dto.shelfId,
      name: sanitizeName(dto.name),
      order: existing.length,
      updatedAt: now,
      syncStatus: 'local',
    }
    await db.cells.add(cell)
    return cell
  }

  async update(id: string, data: Partial<Pick<Cell, 'name'>>): Promise<Cell> {
    const existing = await db.cells.get(id)
    if (!existing) throw new Error('Cell not found')

    const updated: Cell = {
      ...existing,
      ...data,
      ...(data.name !== undefined ? { name: sanitizeName(data.name) } : {}),
      updatedAt: nowIso(),
      syncStatus: 'local',
    }
    await db.cells.put(updated)
    return updated
  }

  async delete(id: string): Promise<void> {
    const items = await db.items.where('cellId').equals(id).toArray()
    await db.transaction('rw', [db.cells, db.items], async () => {
      for (const item of items) {
        await db.items.update(item.id, { cellId: undefined })
      }
      await db.cells.delete(id)
    })
  }
}

export class LocalItemRepository implements IItemRepository {
  async getByParent(parentId: string, _parentType: ContainerType): Promise<Item[]> {
    return db.items.where('parentId').equals(parentId).toArray()
  }

  async getById(id: string): Promise<Item | undefined> {
    return db.items.get(id)
  }

  async create(dto: CreateItemDto): Promise<Item> {
    const now = nowIso()
    const item: Item = {
      id: generateId(),
      parentId: dto.parentId,
      parentType: dto.parentType,
      cellId: dto.cellId,
      name: sanitizeName(dto.name),
      article: sanitizeArticle(dto.article),
      quantity: dto.quantity,
      unit: dto.unit,
      photo: dto.photo,
      notes: sanitizeNotes(dto.notes),
      tags: sanitizeTags(dto.tags),
      lowStockThreshold: dto.lowStockThreshold,
      updatedAt: now,
      syncStatus: 'local',
    }
    await db.items.add(item)
    return item
  }

  async update(dto: UpdateItemDto): Promise<Item> {
    const existing = await db.items.get(dto.id)
    if (!existing) throw new Error('Item not found')

    if (dto.photo !== undefined && dto.photo !== existing.photo && existing.photo) {
      await deleteItemPhoto(existing.photo)
    }

    const { id: _id, ...rest } = dto
    const updated: Item = {
      ...existing,
      ...rest,
      ...(dto.name !== undefined ? { name: sanitizeName(dto.name) } : {}),
      ...(dto.article !== undefined ? { article: sanitizeArticle(dto.article) } : {}),
      ...(dto.notes !== undefined ? { notes: sanitizeNotes(dto.notes) } : {}),
      ...(dto.tags !== undefined ? { tags: sanitizeTags(dto.tags) } : {}),
      updatedAt: nowIso(),
      syncStatus: 'local',
    }
    await db.items.put(updated)
    return updated
  }

  async delete(id: string): Promise<void> {
    const existing = await db.items.get(id)
    if (existing?.photo) {
      await deleteItemPhoto(existing.photo)
    }
    await db.items.delete(id)
  }

  async getAllByWarehouse(warehouseId: string): Promise<Item[]> {
    const warehouse = await db.warehouses.get(warehouseId)
    if (!warehouse) return []

    const zones = await db.zones.where('warehouseId').equals(warehouseId).toArray()
    const zoneIds = zones.map((z) => z.id)
    if (!zoneIds.length) return []

    const containers =
      warehouse.type === 'shelves'
        ? await db.shelves.where('zoneId').anyOf(zoneIds).toArray()
        : await db.boxes.where('zoneId').anyOf(zoneIds).toArray()

    const parentIds = containers.map((c) => c.id)
    if (!parentIds.length) return []

    return db.items.where('parentId').anyOf(parentIds).toArray()
  }

  async getCountsByParentIds(parentIds: string[]): Promise<Record<string, number>> {
    if (!parentIds.length) return {}

    const items = await db.items.where('parentId').anyOf(parentIds).toArray()
    const counts: Record<string, number> = Object.fromEntries(parentIds.map((id) => [id, 0]))

    for (const item of items) {
      counts[item.parentId] = (counts[item.parentId] ?? 0) + 1
    }

    return counts
  }
}

export function createLocalRepositories() {
  return {
    warehouse: new LocalWarehouseRepository(),
    zone: new LocalZoneRepository(),
    container: new LocalContainerRepository(),
    cell: new LocalCellRepository(),
    item: new LocalItemRepository(),
  }
}

export type { WarehouseStats }
