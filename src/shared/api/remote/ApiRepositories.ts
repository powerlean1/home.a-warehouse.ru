import type { Box, CreateBoxDto, CreateShelfDto, Shelf } from '@/entities/container'
import type { CreateCellDto, Cell } from '@/entities/cell'
import type { CreateItemDto, Item, UpdateItemDto } from '@/entities/item'
import type { ContainerType } from '@/entities/container'
import type { CreateWarehouseDto, Warehouse } from '@/entities/warehouse'
import type { CreateZoneDto, Zone } from '@/entities/zone'
import type { WarehouseExportData } from '@/features/warehouse-export/lib/types'
import type {
  ICellRepository,
  IContainerRepository,
  IItemRepository,
  IWarehouseRepository,
  IZoneRepository,
  Repositories,
  WarehouseStats,
} from '@/shared/api/repositories/types'
import { apiRequest, ApiError } from '@/shared/api/remote/client'

export class ApiWarehouseRepository implements IWarehouseRepository {
  getAll(): Promise<Warehouse[]> {
    return apiRequest<Warehouse[]>('/warehouses')
  }

  getById(id: string): Promise<Warehouse | undefined> {
    return apiRequest<Warehouse>(`/warehouses/${id}`).catch((error) => {
      if (error instanceof ApiError && error.status === 404) {
        return undefined
      }
      throw error
    })
  }

  create(dto: CreateWarehouseDto): Promise<Warehouse> {
    return apiRequest<Warehouse>('/warehouses', { method: 'POST', json: dto })
  }

  update(id: string, data: Partial<Pick<Warehouse, 'name'>>): Promise<Warehouse> {
    return apiRequest<Warehouse>(`/warehouses/${id}`, { method: 'PATCH', json: data })
  }

  async delete(id: string): Promise<void> {
    await apiRequest<void>(`/warehouses/${id}`, { method: 'DELETE' })
  }

  getStats(warehouseId: string): Promise<WarehouseStats> {
    return apiRequest<WarehouseStats>(`/warehouses/${warehouseId}/stats`)
  }

  exportData(warehouseId: string): Promise<WarehouseExportData | null> {
    return apiRequest<WarehouseExportData>(`/warehouses/${warehouseId}/export`).catch((error) => {
      if (error instanceof ApiError && error.status === 404) {
        return null
      }
      throw error
    })
  }
}

export class ApiZoneRepository implements IZoneRepository {
  getByWarehouse(warehouseId: string): Promise<Zone[]> {
    return apiRequest<Zone[]>(`/warehouses/${warehouseId}/zones`)
  }

  getById(id: string): Promise<Zone | undefined> {
    return apiRequest<Zone>(`/zones/${id}`).catch((error) => {
      if (error instanceof ApiError && error.status === 404) {
        return undefined
      }
      throw error
    })
  }

  create(dto: CreateZoneDto): Promise<Zone> {
    return apiRequest<Zone>(`/warehouses/${dto.warehouseId}/zones`, {
      method: 'POST',
      json: { name: dto.name },
    })
  }

  async delete(id: string): Promise<void> {
    await apiRequest<void>(`/zones/${id}`, { method: 'DELETE' })
  }
}

export class ApiContainerRepository implements IContainerRepository {
  getShelvesByZone(zoneId: string): Promise<Shelf[]> {
    return apiRequest<Shelf[]>(`/zones/${zoneId}/shelves`)
  }

  getBoxesByZone(zoneId: string): Promise<Box[]> {
    return apiRequest<Box[]>(`/zones/${zoneId}/boxes`)
  }

  getShelfById(id: string): Promise<Shelf | undefined> {
    return apiRequest<Shelf>(`/shelves/${id}`).catch(() => undefined)
  }

  getBoxById(id: string): Promise<Box | undefined> {
    return apiRequest<Box>(`/boxes/${id}`).catch(() => undefined)
  }

  createShelf(dto: CreateShelfDto): Promise<Shelf> {
    return apiRequest<Shelf>(`/zones/${dto.zoneId}/shelves`, {
      method: 'POST',
      json: { name: dto.name },
    })
  }

  createBox(dto: CreateBoxDto): Promise<Box> {
    return apiRequest<Box>(`/zones/${dto.zoneId}/boxes`, {
      method: 'POST',
      json: { name: dto.name, label: dto.label },
    })
  }

  updateShelf(
    id: string,
    data: Partial<Pick<Shelf, 'name' | 'zoneId' | 'unassignedLabel'>>,
  ): Promise<Shelf> {
    return apiRequest<Shelf>(`/shelves/${id}`, { method: 'PATCH', json: data })
  }

  updateBox(id: string, data: Partial<Pick<Box, 'name' | 'label'>>): Promise<Box> {
    return apiRequest<Box>(`/boxes/${id}`, { method: 'PATCH', json: data })
  }

  async deleteShelf(id: string): Promise<void> {
    await apiRequest<void>(`/shelves/${id}`, { method: 'DELETE' })
  }

  async deleteBox(id: string): Promise<void> {
    await apiRequest<void>(`/boxes/${id}`, { method: 'DELETE' })
  }
}

export class ApiCellRepository implements ICellRepository {
  getByShelf(shelfId: string): Promise<Cell[]> {
    return apiRequest<Cell[]>(`/shelves/${shelfId}/cells`)
  }

  getById(id: string): Promise<Cell | undefined> {
    return apiRequest<Cell>(`/cells/${id}`).catch(() => undefined)
  }

  create(dto: CreateCellDto): Promise<Cell> {
    return apiRequest<Cell>(`/shelves/${dto.shelfId}/cells`, {
      method: 'POST',
      json: { name: dto.name },
    })
  }

  update(id: string, data: Partial<Pick<Cell, 'name'>>): Promise<Cell> {
    return apiRequest<Cell>(`/cells/${id}`, { method: 'PATCH', json: data })
  }

  async delete(id: string): Promise<void> {
    await apiRequest<void>(`/cells/${id}`, { method: 'DELETE' })
  }
}

export class ApiItemRepository implements IItemRepository {
  getByParent(parentId: string, parentType: ContainerType): Promise<Item[]> {
    return apiRequest<Item[]>(`/containers/${parentId}/items?parentType=${parentType}`)
  }

  getById(id: string): Promise<Item | undefined> {
    return apiRequest<Item>(`/items/${id}`).catch(() => undefined)
  }

  create(dto: CreateItemDto): Promise<Item> {
    return apiRequest<Item>(`/containers/${dto.parentId}/items`, {
      method: 'POST',
      json: dto,
    })
  }

  update(dto: UpdateItemDto): Promise<Item> {
    const { id, ...body } = dto
    return apiRequest<Item>(`/items/${id}`, { method: 'PATCH', json: body })
  }

  async delete(id: string): Promise<void> {
    await apiRequest<void>(`/items/${id}`, { method: 'DELETE' })
  }

  getAllByWarehouse(warehouseId: string): Promise<Item[]> {
    return apiRequest<Item[]>(`/warehouses/${warehouseId}/items`)
  }

  getCountsByParentIds(parentIds: string[]): Promise<Record<string, number>> {
    return apiRequest<Record<string, number>>('/items/counts', {
      method: 'POST',
      json: { parentIds },
    })
  }
}

export function createApiRepositories(): Repositories {
  return {
    warehouse: new ApiWarehouseRepository(),
    zone: new ApiZoneRepository(),
    container: new ApiContainerRepository(),
    cell: new ApiCellRepository(),
    item: new ApiItemRepository(),
  }
}
