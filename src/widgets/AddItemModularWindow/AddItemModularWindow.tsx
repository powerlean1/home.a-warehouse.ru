import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Cell } from '@/entities/cell'
import {
  DEFAULT_UNASSIGNED_CELL_LABEL,
  getUnassignedCellLabel,
  UNASSIGNED_CELL_ID,
} from '@/entities/cell'
import type { Box, Shelf } from '@/entities/container'
import type { Zone } from '@/entities/zone'
import { useItemFormFields } from '@/features/item-form'
import {
  useCellRepo,
  useContainerRepo,
  useItemRepo,
  useZoneRepo,
} from '@/shared/hooks/useRepositories'
import { ModularWindow, ModularWindowStickyFooter } from '@/shared/ui/ModularWindow'
import { AddItemFormField, AddItemFormInput, AddItemFormSelect } from '@/shared/ui/ItemFormField'
import { ItemPhotoField } from '@/widgets/ItemPhotoField'

export type AddItemMode = 'shelves' | 'boxes'

interface AddItemModularWindowProps {
  open: boolean
  onClose: () => void
  mode: AddItemMode
  warehouseId: string
  defaultZoneId?: string
  defaultContainerId?: string
  defaultCellId?: string
  onSuccess?: () => void
}

const UNASSIGNED_CELL_VALUE = UNASSIGNED_CELL_ID

export function AddItemModularWindow({
  open,
  onClose,
  mode,
  warehouseId,
  defaultZoneId,
  defaultContainerId,
  defaultCellId,
  onSuccess,
}: AddItemModularWindowProps) {
  const zoneRepo = useZoneRepo()
  const containerRepo = useContainerRepo()
  const cellRepo = useCellRepo()
  const itemRepo = useItemRepo()

  const {
    name,
    setName,
    article,
    setArticle,
    photo,
    setPhoto,
    error,
    setError,
    loading,
    setLoading,
    validateName,
    resetFields,
  } = useItemFormFields()

  const [zones, setZones] = useState<Zone[]>([])
  const [containersByZone, setContainersByZone] = useState<Record<string, (Shelf | Box)[]>>({})
  const [zoneId, setZoneId] = useState('')
  const [containerId, setContainerId] = useState('')
  const [cells, setCells] = useState<Cell[]>([])
  const [cellId, setCellId] = useState('')

  const isShelves = mode === 'shelves'
  const lockedToShelf = isShelves && Boolean(defaultContainerId)
  const containerOptions = useMemo(
    () => (zoneId ? (containersByZone[zoneId] ?? []) : []),
    [zoneId, containersByZone],
  )

  const unassignedCellLabel = useMemo(() => {
    if (!isShelves || !containerId) return DEFAULT_UNASSIGNED_CELL_LABEL

    for (const containers of Object.values(containersByZone)) {
      const shelf = containers.find((container) => container.id === containerId)
      if (shelf) return getUnassignedCellLabel(shelf as Shelf)
    }

    return DEFAULT_UNASSIGNED_CELL_LABEL
  }, [isShelves, containerId, containersByZone])

  const loadData = useCallback(async () => {
    const zoneList = await zoneRepo.getByWarehouse(warehouseId)
    const containers: Record<string, (Shelf | Box)[]> = {}

    await Promise.all(
      zoneList.map(async (zone) => {
        containers[zone.id] = isShelves
          ? await containerRepo.getShelvesByZone(zone.id)
          : await containerRepo.getBoxesByZone(zone.id)
      }),
    )

    setZones(zoneList)
    setContainersByZone(containers)
  }, [warehouseId, zoneRepo, containerRepo, isShelves])

  useEffect(() => {
    if (!open) return
    resetFields()
    void loadData()
  }, [open, resetFields, loadData])

  useEffect(() => {
    if (!open || lockedToShelf) return

    if (zones.length === 0) return

    const initialZoneId =
      defaultZoneId && zones.some((zone) => zone.id === defaultZoneId)
        ? defaultZoneId
        : zones[0].id

    setZoneId(initialZoneId)
  }, [open, zones, defaultZoneId, lockedToShelf])

  useEffect(() => {
    if (!open) return

    if (lockedToShelf) {
      setContainerId(defaultContainerId!)
      return
    }

    if (!zoneId) return

    const containers = containersByZone[zoneId] ?? []
    if (containers.length === 0) {
      setContainerId('')
      return
    }

    const preferredId =
      defaultContainerId && containers.some((container) => container.id === defaultContainerId)
        ? defaultContainerId
        : containers[0].id

    setContainerId(preferredId)
  }, [open, zoneId, containersByZone, defaultContainerId, lockedToShelf])

  useEffect(() => {
    if (!open || !isShelves || !containerId) {
      setCells([])
      setCellId('')
      return
    }

    let cancelled = false

    cellRepo.getByShelf(containerId).then((cellList) => {
      if (cancelled) return

      setCells(cellList)

      if (cellList.length === 0) {
        setCellId(UNASSIGNED_CELL_VALUE)
        return
      }

      const preferredCellId =
        defaultCellId && cellList.some((cell) => cell.id === defaultCellId)
          ? defaultCellId
          : cellList[0].id

      setCellId(preferredCellId)
    })

    return () => {
      cancelled = true
    }
  }, [open, isShelves, containerId, cellRepo, defaultCellId])

  const handleZoneChange = (nextZoneId: string) => {
    setZoneId(nextZoneId)
    const containers = containersByZone[nextZoneId] ?? []
    setContainerId(containers[0]?.id ?? '')
  }

  const handleShelfChange = (nextContainerId: string) => {
    setContainerId(nextContainerId)
    setCellId('')
  }

  const handleSubmit = async () => {
    if (!validateName()) return

    if (!containerId) {
      setError(isShelves ? 'В зоне нет стеллажей' : 'В зоне нет коробок')
      return
    }

    if (isShelves && cells.length > 0 && !cellId) {
      setError('Выберите ячейку')
      return
    }

    setLoading(true)
    setError('')

    try {
      await itemRepo.create({
        parentId: containerId,
        parentType: isShelves ? 'shelf' : 'box',
        cellId:
          isShelves && cellId && cellId !== UNASSIGNED_CELL_VALUE ? cellId : undefined,
        name: name.trim(),
        article: article.trim() || undefined,
        quantity: 1,
        photo,
      })

      onSuccess?.()
      onClose()
    } catch (err) {
      console.error('Failed to add item:', err)
      setError('Не удалось добавить товар')
      setLoading(false)
    }
  }

  return (
    <ModularWindow open={open} onClose={onClose}>
      <div className="flex flex-col gap-8 px-3 pt-8">
        <ItemPhotoField photo={photo} onPhotoChange={setPhoto} />

        <AddItemFormField label="Название товара">
          <AddItemFormInput
            value={name}
            onChange={setName}
            placeholder="Зимняя куртка серая"
          />
        </AddItemFormField>

        <AddItemFormField label="Артикул товара">
          <AddItemFormInput
            value={article}
            onChange={setArticle}
            placeholder="Опционально"
          />
        </AddItemFormField>

        {!lockedToShelf && (
          <AddItemFormField label="Выбрать зону">
            <AddItemFormSelect
              value={zoneId}
              onChange={handleZoneChange}
              options={zones.map((zone) => ({ value: zone.id, label: zone.name }))}
            />
          </AddItemFormField>
        )}

        {isShelves && !lockedToShelf && (
          <AddItemFormField label="Выбрать стеллаж">
            <AddItemFormSelect
              value={containerId}
              onChange={handleShelfChange}
              options={containerOptions.map((container) => ({
                value: container.id,
                label: container.name,
              }))}
              placeholder="Нет стеллажей"
            />
          </AddItemFormField>
        )}

        {isShelves && (
          <AddItemFormField label="Выбрать ячейку">
            <AddItemFormSelect
              value={cellId}
              onChange={setCellId}
              options={[
                ...cells.map((cell) => ({ value: cell.id, label: cell.name })),
                { value: UNASSIGNED_CELL_VALUE, label: unassignedCellLabel },
              ]}
              placeholder={cells.length === 0 ? 'Сначала добавьте ячейку' : 'Нет ячеек'}
            />
          </AddItemFormField>
        )}

        {error && <p className="px-3 text-sm text-danger">{error}</p>}
      </div>

      <ModularWindowStickyFooter>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="flex h-[62px] w-full items-center justify-center rounded-[30px] bg-accent-dark text-page-heading font-medium text-white shadow-[0_0_2px_rgba(0,0,0,0.1)] active:scale-[0.98] transition-transform disabled:opacity-60"
        >
          {loading ? 'Добавление…' : 'Добавить'}
        </button>
      </ModularWindowStickyFooter>
    </ModularWindow>
  )
}
