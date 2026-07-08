import { useEffect, useMemo, useState } from 'react'

import type { Box, Shelf } from '@/entities/container'
import type { Zone } from '@/entities/zone'
import type { WarehouseStats } from '@/shared/api/repositories/types'
import { useContainerRepo, useWarehouseRepo, useZoneRepo } from '@/shared/hooks/useRepositories'
import { useLiveQuery } from '@/shared/hooks/useLiveQuery'
import { useAppStore } from '@/shared/stores/appStore'

const EMPTY_STATS: WarehouseStats = {
  totalItems: 0,
  totalZones: 0,
  totalContainers: 0,
  lowStockCount: 0,
}

type ZoneContainers = Record<string, (Shelf | Box)[]>

function aggregateStats(statsList: WarehouseStats[]): WarehouseStats {
  return statsList.reduce(
    (acc, whStats) => ({
      totalItems: acc.totalItems + whStats.totalItems,
      totalZones: acc.totalZones + whStats.totalZones,
      totalContainers: acc.totalContainers + whStats.totalContainers,
      lowStockCount: acc.lowStockCount + whStats.lowStockCount,
    }),
    EMPTY_STATS,
  )
}

export function useHomeData() {
  const warehouseRepo = useWarehouseRepo()
  const zoneRepo = useZoneRepo()
  const containerRepo = useContainerRepo()
  const activeWarehouseId = useAppStore((s) => s.activeWarehouseId)
  const setActiveWarehouseId = useAppStore((s) => s.setActiveWarehouseId)

  const warehouses = useLiveQuery(() => warehouseRepo.getAll(), [warehouseRepo])
  const loading = warehouses === undefined
  const warehouseList = warehouses ?? []

  const [statsByWarehouseId, setStatsByWarehouseId] = useState<Record<string, WarehouseStats>>({})

  const structureSnapshot = useLiveQuery(
    async () => {
      if (!activeWarehouseId || !warehouses) {
        return { zones: [] as Zone[], containersByZone: {} as ZoneContainers }
      }

      const warehouse = warehouses.find((wh) => wh.id === activeWarehouseId)
      if (!warehouse) {
        return { zones: [] as Zone[], containersByZone: {} as ZoneContainers }
      }

      const zoneList = await zoneRepo.getByWarehouse(activeWarehouseId)
      const containers: ZoneContainers = {}

      await Promise.all(
        zoneList.map(async (zone) => {
          containers[zone.id] =
            warehouse.type === 'shelves'
              ? await containerRepo.getShelvesByZone(zone.id)
              : await containerRepo.getBoxesByZone(zone.id)
        }),
      )

      return { zones: zoneList, containersByZone: containers }
    },
    [activeWarehouseId, warehouses, zoneRepo, containerRepo],
  )

  const structureZones = structureSnapshot?.zones ?? []
  const structureContainersByZone = structureSnapshot?.containersByZone ?? {}
  const structureLoading = Boolean(activeWarehouseId) && structureSnapshot === undefined

  const activeWarehouse =
    warehouseList.find((w) => w.id === activeWarehouseId) ?? warehouseList[0] ?? null

  const globalStats = useMemo(
    () => aggregateStats(Object.values(statsByWarehouseId)),
    [statsByWarehouseId],
  )

  const stats = activeWarehouseId
    ? (statsByWarehouseId[activeWarehouseId] ?? EMPTY_STATS)
    : EMPTY_STATS

  const itemCountsByWarehouseId = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(statsByWarehouseId).map(([id, whStats]) => [id, whStats.totalItems]),
      ),
    [statsByWarehouseId],
  )

  useEffect(() => {
    if (loading) return

    let cancelled = false

    async function loadStats() {
      const statsList = await Promise.all(
        warehouseList.map(async (wh) => ({
          id: wh.id,
          stats: await warehouseRepo.getStats(wh.id),
        })),
      )
      if (cancelled) return

      setStatsByWarehouseId(
        Object.fromEntries(statsList.map(({ id, stats: whStats }) => [id, whStats])),
      )
    }

    void loadStats()

    return () => {
      cancelled = true
    }
  }, [loading, warehouseList, warehouseRepo])

  useEffect(() => {
    if (loading) return

    if (warehouseList.length === 0) {
      if (activeWarehouseId !== null) {
        setActiveWarehouseId(null)
      }
      return
    }

    const resolvedId = warehouseList.some((wh) => wh.id === activeWarehouseId)
      ? activeWarehouseId
      : warehouseList[0].id

    if (resolvedId !== activeWarehouseId) {
      setActiveWarehouseId(resolvedId)
    }
  }, [loading, warehouseList, activeWarehouseId, setActiveWarehouseId])

  const selectWarehouse = async (id: string) => {
    if (id === activeWarehouseId) return

    setActiveWarehouseId(id)

    const whStats = await warehouseRepo.getStats(id)
    setStatsByWarehouseId((prev) => ({
      ...prev,
      [id]: whStats,
    }))
  }

  return {
    warehouses: warehouseList,
    activeWarehouse,
    activeWarehouseId,
    stats,
    globalStats,
    itemCountsByWarehouseId,
    structureZones,
    structureContainersByZone,
    structureLoading,
    loading,
    selectWarehouse,
  }
}
