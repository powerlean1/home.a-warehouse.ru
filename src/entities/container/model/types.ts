import type { SyncStatus } from '@/entities/warehouse'

export interface Shelf {
  id: string
  zoneId: string
  name: string
  /** Сканируемый путь QR-кода, привязанный к стеллажу */
  qrCode?: string
  /** Подпись группы товаров без cellId на странице стеллажа */
  unassignedLabel?: string
  order: number
  updatedAt: string
  syncStatus: SyncStatus
}

export interface Box {
  id: string
  zoneId: string
  name: string
  /** Сканируемый путь QR-кода, привязанный к коробке */
  qrCode?: string
  label?: string
  order: number
  updatedAt: string
  syncStatus: SyncStatus
}

export interface CreateShelfDto {
  zoneId: string
  name: string
}

export interface CreateBoxDto {
  zoneId: string
  name: string
  label?: string
}

export type Container = Shelf | Box
export type ContainerType = 'shelf' | 'box'

export function isShelf(_container: Container, type: ContainerType): _container is Shelf {
  return type === 'shelf'
}

export function isBox(_container: Container, type: ContainerType): _container is Box {
  return type === 'box'
}

export function isPalletContainerName(name: string): boolean {
  return /паллет/i.test(name)
}
