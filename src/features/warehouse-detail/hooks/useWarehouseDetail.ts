import { useMemo } from 'react'
import type { Box, Shelf } from '@/entities/container'
import type { Item } from '@/entities/item'
import type { Warehouse } from '@/entities/warehouse'
import type { Zone } from '@/entities/zone'
import { matchesText, normalizeQuery } from '@/features/warehouse-search'
import {
  useContainerRepo,
  useItemRepo,
  useWarehouseRepo,
  useZoneRepo,
} from '@/shared/hooks/useRepositories'
import { useLiveQuery } from '@/shared/hooks/useLiveQuery'

type ZoneContainers = Record<string, (Shelf | Box)[]>

export interface WarehouseDetailSnapshot {
  warehouse: Warehouse | null
  zones: Zone[]
  containersByZone: ZoneContainers
  itemCountByContainerId: Record<string, number>
  itemsByParentId: Record<string, Item[]>
}

export function useWarehouseDetail(warehouseId: string | undefined) {
  const warehouseRepo = useWarehouseRepo()
  const zoneRepo = useZoneRepo()
  const containerRepo = useContainerRepo()
  const itemRepo = useItemRepo()

  const snapshot = useLiveQuery(
    async (): Promise<WarehouseDetailSnapshot | null> => {
      if (!warehouseId) return null

      const wh = await warehouseRepo.getById(warehouseId)
      const zoneList = wh ? await zoneRepo.getByWarehouse(warehouseId) : []

      const containers: ZoneContainers = {}
      if (wh) {
        await Promise.all(
          zoneList.map(async (zone) => {
            containers[zone.id] =
              wh.type === 'shelves'
                ? await containerRepo.getShelvesByZone(zone.id)
                : await containerRepo.getBoxesByZone(zone.id)
          }),
        )
      }

      const allContainerIds = Object.values(containers).flatMap((list) => list.map((c) => c.id))
      const [itemCounts, items] = await Promise.all([
        itemRepo.getCountsByParentIds(allContainerIds),
        itemRepo.getAllByWarehouse(warehouseId),
      ])

      const groupedItems: Record<string, Item[]> = {}
      for (const item of items) {
        ;(groupedItems[item.parentId] ??= []).push(item)
      }

      return {
        warehouse: wh ?? null,
        zones: zoneList,
        containersByZone: containers,
        itemCountByContainerId: itemCounts,
        itemsByParentId: groupedItems,
      }
    },
    [warehouseId, warehouseRepo, zoneRepo, containerRepo, itemRepo],
  )

  const loading = snapshot === undefined
  const warehouse = snapshot?.warehouse ?? null
  const zones = snapshot?.zones ?? []
  const containersByZone = snapshot?.containersByZone ?? {}
  const itemCountByContainerId = snapshot?.itemCountByContainerId ?? {}
  const itemsByParentId = snapshot?.itemsByParentId ?? {}
  const isBoxes = warehouse?.type === 'boxes'

  return {
    warehouse,
    zones,
    containersByZone,
    itemCountByContainerId,
    itemsByParentId,
    loading,
    isBoxes,
  }
}

function containerMatchesQuery(
  container: Shelf | Box,
  query: string,
  itemsByParentId: Record<string, Item[]>,
): boolean {
  if (matchesText(container.name, query)) return true

  return (itemsByParentId[container.id] ?? []).some(
    (item) => matchesText(item.name, query) || matchesText(item.article, query),
  )
}

export function useFilteredZones(
  zones: Zone[],
  containersByZone: ZoneContainers,
  searchQuery: string,
  itemsByParentId: Record<string, Item[]> = {},
) {
  return useMemo(() => {
    const query = normalizeQuery(searchQuery)
    if (!query) return zones

    return zones.filter((zone) => {
      if (matchesText(zone.name, query)) return true
      const containers = containersByZone[zone.id] ?? []
      return containers.some((container) => containerMatchesQuery(container, query, itemsByParentId))
    })
  }, [zones, containersByZone, searchQuery, itemsByParentId])
}
