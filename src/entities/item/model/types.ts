import type { ContainerType } from '@/entities/container'
import type { SyncStatus } from '@/entities/warehouse'

export interface Item {
  id: string
  parentId: string
  parentType: ContainerType
  cellId?: string
  name: string
  article?: string
  quantity: number
  unit?: string
  photo?: string
  notes?: string
  tags?: string[]
  lowStockThreshold?: number
  updatedAt: string
  syncStatus: SyncStatus
}

export interface CreateItemDto {
  parentId: string
  parentType: ContainerType
  cellId?: string
  name: string
  article?: string
  quantity: number
  unit?: string
  photo?: string
  notes?: string
  tags?: string[]
  lowStockThreshold?: number
}

export interface UpdateItemDto extends Partial<Omit<CreateItemDto, 'parentId' | 'parentType'>> {
  id: string
}
