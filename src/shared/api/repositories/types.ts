import type { Box, CreateBoxDto, CreateShelfDto, Shelf } from '@/entities/container'
import type { CreateCellDto, Cell } from '@/entities/cell'
import type { CreateItemDto, Item, UpdateItemDto } from '@/entities/item'
import type { CreateWarehouseDto, Warehouse } from '@/entities/warehouse'
import type { CreateZoneDto, Zone } from '@/entities/zone'
import type { ContainerType } from '@/entities/container'
import type { WarehouseExportData } from '@/features/warehouse-export/lib/types'

export interface WarehouseStats {
  totalItems: number
  totalZones: number
  totalContainers: number
  lowStockCount: number
}

export interface IWarehouseRepository {
  getAll(): Promise<Warehouse[]>
  getById(id: string): Promise<Warehouse | undefined>
  create(dto: CreateWarehouseDto): Promise<Warehouse>
  update(id: string, data: Partial<Pick<Warehouse, 'name'>>): Promise<Warehouse>
  delete(id: string): Promise<void>
  getStats(warehouseId: string): Promise<WarehouseStats>
  exportData(warehouseId: string): Promise<WarehouseExportData | null>
}

export interface IZoneRepository {
  getByWarehouse(warehouseId: string): Promise<Zone[]>
  getById(id: string): Promise<Zone | undefined>
  create(dto: CreateZoneDto): Promise<Zone>
  delete(id: string): Promise<void>
}

export interface IContainerRepository {
  getShelvesByZone(zoneId: string): Promise<Shelf[]>
  getBoxesByZone(zoneId: string): Promise<Box[]>
  getShelfById(id: string): Promise<Shelf | undefined>
  getBoxById(id: string): Promise<Box | undefined>
  createShelf(dto: CreateShelfDto): Promise<Shelf>
  createBox(dto: CreateBoxDto): Promise<Box>
  updateShelf(
    id: string,
    data: Partial<Pick<Shelf, 'name' | 'zoneId' | 'unassignedLabel'>>,
  ): Promise<Shelf>
  updateBox(id: string, data: Partial<Pick<Box, 'name' | 'label'>>): Promise<Box>
  deleteShelf(id: string): Promise<void>
  deleteBox(id: string): Promise<void>
}

export interface ICellRepository {
  getByShelf(shelfId: string): Promise<Cell[]>
  getById(id: string): Promise<Cell | undefined>
  create(dto: CreateCellDto): Promise<Cell>
  update(id: string, data: Partial<Pick<Cell, 'name'>>): Promise<Cell>
  delete(id: string): Promise<void>
}

export interface IItemRepository {
  getByParent(parentId: string, parentType: ContainerType): Promise<Item[]>
  getById(id: string): Promise<Item | undefined>
  create(dto: CreateItemDto): Promise<Item>
  update(dto: UpdateItemDto): Promise<Item>
  delete(id: string): Promise<void>
  getAllByWarehouse(warehouseId: string): Promise<Item[]>
  getCountsByParentIds(parentIds: string[]): Promise<Record<string, number>>
}

export interface Repositories {
  warehouse: IWarehouseRepository
  zone: IZoneRepository
  container: IContainerRepository
  cell: ICellRepository
  item: IItemRepository
}
