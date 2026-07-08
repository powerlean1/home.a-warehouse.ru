import type { Cell } from '@/entities/cell'
import type { ContainerType } from '@/entities/container'
import type { Item } from '@/entities/item'
import type { Zone } from '@/entities/zone'
import {
  useCellRepo,
  useContainerRepo,
  useItemRepo,
  useWarehouseRepo,
  useZoneRepo,
} from '@/shared/hooks/useRepositories'
import { useLiveQuery } from '@/shared/hooks/useLiveQuery'

export interface ContainerDetailSnapshot {
  zoneName: string
  zoneId: string
  containerName: string
  unassignedLabel?: string
  parentType: ContainerType
  cells: Cell[]
  items: Item[]
}

export function useContainerDetail(
  warehouseId: string | undefined,
  containerId: string | undefined,
) {
  const warehouseRepo = useWarehouseRepo()
  const zoneRepo = useZoneRepo()
  const containerRepo = useContainerRepo()
  const cellRepo = useCellRepo()
  const itemRepo = useItemRepo()

  const snapshot = useLiveQuery(
    async (): Promise<ContainerDetailSnapshot | null> => {
      if (!warehouseId || !containerId) return null

      const wh = await warehouseRepo.getById(warehouseId)

      let name = 'Контейнер'
      let type: ContainerType = 'shelf'
      let zone: Zone | undefined
      let unassignedLabel: string | undefined

      if (wh?.type === 'shelves') {
        const shelf = await containerRepo.getShelfById(containerId)
        name = shelf?.name ?? 'Стеллаж'
        type = 'shelf'
        unassignedLabel = shelf?.unassignedLabel
        if (shelf) {
          zone = await zoneRepo.getById(shelf.zoneId)
        }
      } else if (wh) {
        const box = await containerRepo.getBoxById(containerId)
        name = box?.name ?? 'Коробка'
        type = 'box'
        if (box) {
          zone = await zoneRepo.getById(box.zoneId)
        }
      }

      const itemList = await itemRepo.getByParent(containerId, type)
      const cellList = type === 'shelf' ? await cellRepo.getByShelf(containerId) : []

      return {
        zoneName: zone?.name ?? '',
        zoneId: zone?.id ?? '',
        containerName: name,
        unassignedLabel,
        parentType: type,
        cells: cellList,
        items: itemList,
      }
    },
    [warehouseId, containerId, warehouseRepo, containerRepo, zoneRepo, cellRepo, itemRepo],
  )

  const loading = snapshot === undefined

  return {
    zoneName: snapshot?.zoneName ?? '',
    zoneId: snapshot?.zoneId ?? '',
    containerName: snapshot?.containerName ?? '',
    unassignedLabel: snapshot?.unassignedLabel,
    parentType: snapshot?.parentType ?? 'shelf',
    cells: snapshot?.cells ?? [],
    items: snapshot?.items ?? [],
    loading,
  }
}
