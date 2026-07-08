import { useEffect, useMemo, useState } from 'react'

import type { Box, Shelf } from '@/entities/container'
import type { Zone } from '@/entities/zone'
import { buildCreatedContainerInfo, type CreatedContainerInfo } from '@/features/warehouse-qr/lib/containerQrUrl'
import { ContainerQrModularWindow } from '@/features/warehouse-qr/ui/ContainerQrModularWindow'
import {
  useContainerRepo,
  useZoneRepo,
} from '@/shared/hooks/useRepositories'
import { EditModalActionButton, EditModalTabButton } from '@/shared/ui/EditModal'
import {
  ItemFormField,
  ItemFormInput,
  ItemFormSelect,
} from '@/shared/ui/ItemFormField'
import { ModularWindow, ModularWindowStickyFooter } from '@/shared/ui/ModularWindow'

export type WarehouseEditMode = 'shelves' | 'boxes'

type EditTab = 'add' | 'delete'
type EditView = 'edit' | 'qr'

interface WarehouseEditModularWindowProps {
  open: boolean
  onClose: () => void
  mode: WarehouseEditMode
  warehouseId: string
  warehouseName?: string
  zones: Zone[]
  containersByZone: Record<string, (Shelf | Box)[]>
  defaultZoneId?: string
  onSuccess?: () => void
  onDeleteWarehouse?: () => void | Promise<void>
}

export function WarehouseEditModularWindow({
  open,
  onClose,
  mode,
  warehouseId,
  warehouseName,
  zones,
  containersByZone,
  defaultZoneId,
  onSuccess,
  onDeleteWarehouse,
}: WarehouseEditModularWindowProps) {
  const zoneRepo = useZoneRepo()
  const containerRepo = useContainerRepo()

  const isShelves = mode === 'shelves'

  const [tab, setTab] = useState<EditTab>('add')
  const [zoneName, setZoneName] = useState('')
  const [addZoneId, setAddZoneId] = useState('')
  const [containerName, setContainerName] = useState('')
  const [deleteZoneId, setDeleteZoneId] = useState('')
  const [deleteContainerId, setDeleteContainerId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [addedContainers, setAddedContainers] = useState<CreatedContainerInfo[]>([])
  const [view, setView] = useState<EditView>('edit')

  const initialZoneId = useMemo(() => {
    if (defaultZoneId && zones.some((zone) => zone.id === defaultZoneId)) {
      return defaultZoneId
    }
    return zones[0]?.id ?? ''
  }, [defaultZoneId, zones])

  const allContainerOptions = useMemo(
    () =>
      zones.flatMap((zone) =>
        (containersByZone[zone.id] ?? []).map((container) => ({
          value: container.id,
          label: `${zone.name}, ${container.name}`,
        })),
      ),
    [zones, containersByZone],
  )

  const firstContainerId = allContainerOptions[0]?.value ?? ''

  const resetForm = () => {
    setTab('add')
    setZoneName('')
    setContainerName('')
    setError('')
    setLoading(false)
    setAddZoneId(initialZoneId)
    setDeleteZoneId(initialZoneId)
    setDeleteContainerId(firstContainerId)
  }

  const resetAll = () => {
    resetForm()
    setAddedContainers([])
    setView('edit')
  }

  useEffect(() => {
    if (!open) {
      resetAll()
      return
    }
    resetForm()
    setView('edit')
    setAddedContainers([])
  }, [open, initialZoneId, firstContainerId])

  const handleClose = () => {
    resetAll()
    onClose()
  }

  const handleQrClose = () => {
    handleClose()
  }

  const handleAddZone = async () => {
    if (!zoneName.trim()) return
    setLoading(true)
    setError('')
    try {
      await zoneRepo.create({ warehouseId, name: zoneName.trim() })
      setZoneName('')
      onSuccess?.()
    } catch (err) {
      console.error('Failed to add zone:', err)
      setError('Не удалось добавить зону')
    } finally {
      setLoading(false)
    }
  }

  const handleAddContainer = async () => {
    if (!addZoneId || !containerName.trim()) return
    setLoading(true)
    setError('')
    try {
      const zone = zones.find((item) => item.id === addZoneId)
      const container = isShelves
        ? await containerRepo.createShelf({ zoneId: addZoneId, name: containerName.trim() })
        : await containerRepo.createBox({ zoneId: addZoneId, name: containerName.trim() })

      setAddedContainers((current) => [
        ...current,
        buildCreatedContainerInfo(warehouseId, container, zone?.name ?? ''),
      ])
      setView('qr')
      setContainerName('')
      onSuccess?.()
    } catch (err) {
      console.error('Failed to add container:', err)
      setError(isShelves ? 'Не удалось добавить стеллаж' : 'Не удалось добавить коробку')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteContainer = async () => {
    if (!deleteContainerId) return
    setLoading(true)
    setError('')
    try {
      if (isShelves) {
        await containerRepo.deleteShelf(deleteContainerId)
      } else {
        await containerRepo.deleteBox(deleteContainerId)
      }
      onSuccess?.()
    } catch (err) {
      console.error('Failed to delete container:', err)
      setError(isShelves ? 'Не удалось удалить стеллаж' : 'Не удалось удалить коробку')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteZone = async () => {
    if (!deleteZoneId) return
    setLoading(true)
    setError('')
    try {
      await zoneRepo.delete(deleteZoneId)
      onSuccess?.()
    } catch (err) {
      console.error('Failed to delete zone:', err)
      setError('Не удалось удалить зону')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteWarehouse = async () => {
    if (!onDeleteWarehouse) return

    const confirmed = window.confirm(
      warehouseName
        ? `Удалить «${warehouseName}»? Все зоны, ${isShelves ? 'стеллажи' : 'коробки'} и товары будут удалены без возможности восстановления.`
        : 'Удалить склад? Все данные будут удалены без возможности восстановления.',
    )
    if (!confirmed) return

    setLoading(true)
    setError('')
    try {
      await onDeleteWarehouse()
      handleClose()
    } catch (err) {
      console.error('Failed to delete warehouse:', err)
      setError('Не удалось удалить склад')
      setLoading(false)
    }
  }

  const addContainerTitle = isShelves ? 'Добавить новый стеллаж' : 'Добавить новую коробку'
  const deleteContainerTitle = isShelves ? 'Удалить стеллаж' : 'Удалить коробку'
  const containerPlaceholder = isShelves ? 'Например, С-1' : 'Например, С-1'

  return (
    <>
      <ModularWindow open={open && view === 'edit'} onClose={handleClose}>
      <div className="flex flex-col gap-8 px-3 pt-8">
        <h2 className="px-3 text-modal-title font-medium text-accent-dark">Редактирование</h2>

        <div className="flex items-center gap-2 px-3">
          <EditModalTabButton active={tab === 'add'} onClick={() => setTab('add')}>
            Добавление
          </EditModalTabButton>
          <EditModalTabButton active={tab === 'delete'} onClick={() => setTab('delete')}>
            Удаление
          </EditModalTabButton>
        </div>

        {tab === 'add' ? (
          <>
            <div className="flex flex-col gap-5">
              <ItemFormField label="Добавить новую зону">
                <ItemFormInput
                  value={zoneName}
                  onChange={setZoneName}
                  placeholder="Например, Одежда"
                />
              </ItemFormField>
              <ModularWindowStickyFooter>
                <EditModalActionButton disabled={loading} onClick={handleAddZone}>
                  {loading ? 'Добавление…' : 'Добавить'}
                </EditModalActionButton>
              </ModularWindowStickyFooter>
            </div>

            {zones.length > 0 && (
              <div className="flex flex-col gap-5">
                <ItemFormField label={addContainerTitle}>
                  <ItemFormSelect
                    value={addZoneId}
                    onChange={setAddZoneId}
                    options={zones.map((zone) => ({ value: zone.id, label: zone.name }))}
                  />
                  <ItemFormInput
                    value={containerName}
                    onChange={setContainerName}
                    placeholder={containerPlaceholder}
                  />
                </ItemFormField>
                <ModularWindowStickyFooter>
                  <EditModalActionButton disabled={loading} onClick={handleAddContainer}>
                    {loading ? 'Добавление…' : 'Добавить'}
                  </EditModalActionButton>
                </ModularWindowStickyFooter>
              </div>
            )}
          </>
        ) : (
          <>
            {isShelves ? (
              <div className="flex flex-col gap-5">
                <ItemFormField label={deleteContainerTitle}>
                  <ItemFormSelect
                    value={deleteContainerId}
                    onChange={setDeleteContainerId}
                    options={allContainerOptions}
                    placeholder={allContainerOptions.length === 0 ? 'Нет стеллажей' : undefined}
                  />
                </ItemFormField>
                <ModularWindowStickyFooter>
                  <EditModalActionButton
                    variant="danger"
                    disabled={loading || !deleteContainerId}
                    onClick={handleDeleteContainer}
                  >
                    {loading ? 'Удаление…' : 'Удалить'}
                  </EditModalActionButton>
                </ModularWindowStickyFooter>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                <ItemFormField label="Удалить зону">
                  <ItemFormSelect
                    value={deleteZoneId}
                    onChange={setDeleteZoneId}
                    options={zones.map((zone) => ({ value: zone.id, label: zone.name }))}
                  />
                </ItemFormField>
                <ModularWindowStickyFooter>
                  <EditModalActionButton
                    variant="danger"
                    disabled={loading || !deleteZoneId}
                    onClick={handleDeleteZone}
                  >
                    {loading ? 'Удаление…' : 'Удалить'}
                  </EditModalActionButton>
                </ModularWindowStickyFooter>
              </div>
            )}

            <div className="flex flex-col gap-5">
              <ItemFormField label={isShelves ? 'Удалить зону' : deleteContainerTitle}>
                {isShelves ? (
                  <ItemFormSelect
                    value={deleteZoneId}
                    onChange={setDeleteZoneId}
                    options={zones.map((zone) => ({ value: zone.id, label: zone.name }))}
                  />
                ) : (
                  <ItemFormSelect
                    value={deleteContainerId}
                    onChange={setDeleteContainerId}
                    options={allContainerOptions}
                    placeholder={allContainerOptions.length === 0 ? 'Нет коробок' : undefined}
                  />
                )}
              </ItemFormField>
              <ModularWindowStickyFooter>
                <EditModalActionButton
                  variant="danger"
                  disabled={loading || (isShelves ? !deleteZoneId : !deleteContainerId)}
                  onClick={isShelves ? handleDeleteZone : handleDeleteContainer}
                >
                  {loading ? 'Удаление…' : 'Удалить'}
                </EditModalActionButton>
              </ModularWindowStickyFooter>
            </div>

            {onDeleteWarehouse && (
              <ModularWindowStickyFooter>
                <EditModalActionButton disabled={loading} onClick={handleDeleteWarehouse}>
                  {loading ? 'Удаление…' : 'Удалить склад'}
                </EditModalActionButton>
              </ModularWindowStickyFooter>
            )}
          </>
        )}

        {error && <p className="px-3 text-sm text-danger">{error}</p>}
      </div>
      </ModularWindow>

      <ContainerQrModularWindow
        open={open && view === 'qr'}
        onClose={handleQrClose}
        warehouseId={warehouseId}
        warehouseName={warehouseName}
        type={isShelves ? 'shelves' : 'boxes'}
        containers={addedContainers}
      />
    </>
  )
}
