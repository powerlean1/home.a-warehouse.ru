import type { Box, Shelf } from '@/entities/container'
import type { Repositories } from '@/shared/api/repositories/types'
import { matchesText, normalizeQuery } from './matchQuery'

export type WarehouseSearchMatchType = 'zone' | 'container' | 'item'

export interface WarehouseSearchResult {
  warehouseId: string
  zoneId: string
  containerId?: string
  matchType: WarehouseSearchMatchType
}

type ZoneContainers = Record<string, (Shelf | Box)[]>

export async function searchWarehouse(
  repos: Pick<Repositories, 'warehouse' | 'zone' | 'container' | 'item'>,
  query: string,
): Promise<WarehouseSearchResult | null> {
  const normalizedQuery = normalizeQuery(query)
  if (!normalizedQuery) return null

  const warehouses = await repos.warehouse.getAll()

  for (const warehouse of warehouses) {
    const zones = await repos.zone.getByWarehouse(warehouse.id)
    const containersByZone: ZoneContainers = {}

    await Promise.all(
      zones.map(async (zone) => {
        containersByZone[zone.id] =
          warehouse.type === 'shelves'
            ? await repos.container.getShelvesByZone(zone.id)
            : await repos.container.getBoxesByZone(zone.id)
      }),
    )

    const containerZoneId = new Map<string, string>()
    for (const zone of zones) {
      for (const container of containersByZone[zone.id] ?? []) {
        containerZoneId.set(container.id, zone.id)
      }
    }

    for (const zone of zones) {
      if (matchesText(zone.name, normalizedQuery)) {
        return { warehouseId: warehouse.id, zoneId: zone.id, matchType: 'zone' }
      }
    }

    for (const zone of zones) {
      for (const container of containersByZone[zone.id] ?? []) {
        if (matchesText(container.name, normalizedQuery)) {
          return {
            warehouseId: warehouse.id,
            zoneId: zone.id,
            containerId: container.id,
            matchType: 'container',
          }
        }
      }
    }

    const items = await repos.item.getAllByWarehouse(warehouse.id)
    for (const item of items) {
      if (!matchesText(item.name, normalizedQuery) && !matchesText(item.article, normalizedQuery)) {
        continue
      }

      const zoneId = containerZoneId.get(item.parentId)
      if (!zoneId) continue

      return {
        warehouseId: warehouse.id,
        zoneId,
        containerId: item.parentId,
        matchType: 'item',
      }
    }
  }

  return null
}
