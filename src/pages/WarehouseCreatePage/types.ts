import { generateId } from '@/shared/lib/id'
import type { WarehouseType } from '@/entities/warehouse'

export interface CreatedContainerInfo {
  id: string
  name: string
  zoneName: string
  qrCode?: string
  /** ID контейнера из шага расстановки — для синхронизации с созданным складом */
  setupId?: string
}

export interface SetupContainer {
  id: string
  name: string
}

export interface SetupZone {
  id: string
  name: string
  containers: SetupContainer[]
}

export interface WarehouseCreateDraft {
  name: string
  zoneCount: number
  type: WarehouseType
  containerCount: number
  needsPlacement: boolean
  zones: SetupZone[]
}

export function resolveCreateMode(
  zoneCount: number,
  type: WarehouseType,
  containerCount: number,
) {
  if (zoneCount >= 1 && containerCount >= 1) {
    return {
      type,
      containerCount,
      needsPlacement: true,
    }
  }

  return {
    type,
    containerCount,
    needsPlacement: false,
  }
}

export function createInitialZones(count: number): SetupZone[] {
  return Array.from({ length: count }, (_, index) => ({
    id: generateId(),
    name: `Зона ${index + 1}`,
    containers: [],
  }))
}

export function countAssignedContainers(zones: SetupZone[]): number {
  return zones.reduce((sum, zone) => sum + zone.containers.length, 0)
}

export function validateZoneNames(zones: SetupZone[]): string | null {
  for (const zone of zones) {
    if (!zone.name.trim()) {
      return 'Введите название для каждой зоны'
    }
  }

  const normalized = zones.map((zone) => zone.name.trim().toLowerCase())
  if (new Set(normalized).size !== normalized.length) {
    return 'Названия зон должны быть уникальными'
  }

  return null
}

export function containerLabel(type: WarehouseType, index: number): string {
  return type === 'shelves' ? `Стеллаж С-${index}` : `Коробка С-${index}`
}

export { isPalletContainerName } from '@/entities/container'

export function buildContainerPreviewFromPlacement(
  zones: SetupZone[],
  type: WarehouseType,
  containerCount: number,
  needsPlacement: boolean,
): CreatedContainerInfo[] {
  if (needsPlacement) {
    return zones.flatMap((zone) =>
      zone.containers.map((container) => ({
        id: container.id,
        name: container.name,
        zoneName: zone.name,
      })),
    )
  }

  if (containerCount <= 0) return []

  return Array.from({ length: containerCount }, (_, index) => ({
    id: `preview-${index}`,
    name: containerLabel(type, index + 1),
    zoneName: 'Зона 1',
  }))
}

export function getPlacementSetupIds(zones: SetupZone[]): string[] {
  return zones
    .flatMap((zone) => zone.containers.map((container) => container.id))
    .sort()
}

export function getCreatedSetupIds(containers: CreatedContainerInfo[]): string[] {
  return containers
    .map((container) => container.setupId)
    .filter((id): id is string => Boolean(id))
    .sort()
}

export function placementMatchesCreated(
  zones: SetupZone[],
  created: CreatedContainerInfo[],
): boolean {
  const previewIds = getPlacementSetupIds(zones)
  const createdIds = getCreatedSetupIds(created)

  if (previewIds.length === 0) return created.length === 0
  if (previewIds.length !== createdIds.length) return false

  return previewIds.every((id, index) => id === createdIds[index])
}

export function mergePlacementContainersWithCreated(
  preview: CreatedContainerInfo[],
  created: CreatedContainerInfo[],
): CreatedContainerInfo[] {
  if (created.length === 0) return preview

  const createdBySetupId = new Map(
    created
      .filter((container) => container.setupId)
      .map((container) => [container.setupId as string, container]),
  )
  const createdByKey = new Map(
    created.map((container) => [`${container.zoneName}::${container.name}`, container]),
  )

  return preview.map((container) => {
    const fromSetupId = createdBySetupId.get(container.id)
    if (fromSetupId) {
      return { ...fromSetupId, name: container.name, zoneName: container.zoneName }
    }

    const fromKey = createdByKey.get(`${container.zoneName}::${container.name}`)
    if (fromKey) {
      return { ...fromKey, name: container.name, zoneName: container.zoneName }
    }

    return container
  })
}

export function getWizardStepCount(
  needsPlacement: boolean,
  containerCount: number,
): number {
  let total = 1
  if (needsPlacement) total++
  if (containerCount > 0) total++
  return total
}
