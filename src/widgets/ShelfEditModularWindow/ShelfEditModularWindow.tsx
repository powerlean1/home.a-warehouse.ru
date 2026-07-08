import { useCallback, useEffect, useMemo, useState } from 'react'

import type { Cell } from '@/entities/cell'
import {
  DEFAULT_UNASSIGNED_CELL_LABEL,
  getUnassignedCellLabel,
  UNASSIGNED_CELL_ID,
} from '@/entities/cell'
import type { Shelf } from '@/entities/container'
import type { Zone } from '@/entities/zone'
import {
  useCellRepo,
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

type EditTab = 'rename' | 'delete'

interface ShelfEditModularWindowProps {
  open: boolean
  onClose: () => void
  warehouseId: string
  shelfId: string
  zoneId: string
  zoneName: string
  shelfName: string
  unassignedLabel?: string
  cells: Cell[]
  onSuccess?: () => void
  onDeleteShelf?: () => void | Promise<void>
}

export function ShelfEditModularWindow({
  open,
  onClose,
  warehouseId,
  shelfId,
  zoneId,
  zoneName,
  shelfName,
  unassignedLabel,
  cells,
  onSuccess,
  onDeleteShelf,
}: ShelfEditModularWindowProps) {
  const zoneRepo = useZoneRepo()
  const containerRepo = useContainerRepo()
  const cellRepo = useCellRepo()

  const [tab, setTab] = useState<EditTab>('rename')
  const [zones, setZones] = useState<Zone[]>([])
  const [shelvesByZone, setShelvesByZone] = useState<Record<string, Shelf[]>>({})
  const [renameZoneId, setRenameZoneId] = useState(zoneId)
  const [renameShelfName, setRenameShelfName] = useState(shelfName)
  const [renameCellId, setRenameCellId] = useState('')
  const [renameCellName, setRenameCellName] = useState('')
  const [deleteShelfId, setDeleteShelfId] = useState(shelfId)
  const [deleteCellId, setDeleteCellId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const unassignedCellLabel = getUnassignedCellLabel({ unassignedLabel })

  const cellOptions = useMemo(
    () => [
      ...cells.map((cell) => ({
        value: cell.id,
        label: `${zoneName}, ${cell.name}`,
      })),
      {
        value: UNASSIGNED_CELL_ID,
        label: `${zoneName}, ${unassignedCellLabel}`,
      },
    ],
    [cells, zoneName, unassignedCellLabel],
  )

  const allShelfOptions = useMemo(
    () =>
      zones.flatMap((zone) =>
        (shelvesByZone[zone.id] ?? []).map((shelf) => ({
          value: shelf.id,
          label: `${zone.name}, ${shelf.name}`,
        })),
      ),
    [zones, shelvesByZone],
  )

  const deleteCellOptions = useMemo(
    () =>
      cells.map((cell) => ({
        value: cell.id,
        label: `${shelfName}, ${cell.name}`,
      })),
    [cells, shelfName],
  )

  const getShelfName = useCallback(
    (shelves: Record<string, Shelf[]>) =>
      Object.values(shelves)
        .flat()
        .find((item) => item.id === shelfId)?.name ?? shelfName,
    [shelfId, shelfName],
  )

  const loadZonesAndShelves = useCallback(async () => {
    const zoneList = await zoneRepo.getByWarehouse(warehouseId)
    const shelves: Record<string, Shelf[]> = {}

    await Promise.all(
      zoneList.map(async (zone) => {
        shelves[zone.id] = await containerRepo.getShelvesByZone(zone.id)
      }),
    )

    setZones(zoneList)
    setShelvesByZone(shelves)
    setRenameShelfName(getShelfName(shelves))
    return shelves
  }, [warehouseId, zoneRepo, containerRepo, getShelfName])

  const resetForm = useCallback(() => {
    setTab('rename')
    setRenameZoneId(zoneId)
    setRenameShelfName(shelfName)
    setRenameCellId(cells[0]?.id ?? UNASSIGNED_CELL_ID)
    setRenameCellName(
      cells[0]?.name ?? unassignedCellLabel,
    )
    setDeleteShelfId(shelfId)
    setDeleteCellId(cells[0]?.id ?? '')
    setError('')
    setLoading(false)
  }, [zoneId, shelfId, shelfName, cells, unassignedCellLabel])

  const handleRenameZoneChange = (nextZoneId: string) => {
    setRenameZoneId(nextZoneId)
    setRenameShelfName(getShelfName(shelvesByZone))
  }

  useEffect(() => {
    if (!open) return

    resetForm()
    void loadZonesAndShelves()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initialize only when the modal opens
  }, [open])

  useEffect(() => {
    if (!renameCellId) return
    if (renameCellId === UNASSIGNED_CELL_ID) {
      setRenameCellName(unassignedCellLabel)
      return
    }
    const cell = cells.find((item) => item.id === renameCellId)
    if (cell) setRenameCellName(cell.name)
  }, [renameCellId, cells, unassignedCellLabel])

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const handleRenameShelf = async () => {
    if (!renameShelfName.trim()) return
    setLoading(true)
    setError('')
    try {
      await containerRepo.updateShelf(shelfId, {
        name: renameShelfName.trim(),
        zoneId: renameZoneId,
      })
      await loadZonesAndShelves()
      onSuccess?.()
    } catch (err) {
      console.error('Failed to rename shelf:', err)
      setError('Не удалось изменить название стеллажа')
    } finally {
      setLoading(false)
    }
  }

  const handleRenameCell = async () => {
    if (!renameCellId || !renameCellName.trim()) return
    setLoading(true)
    setError('')
    try {
      if (renameCellId === UNASSIGNED_CELL_ID) {
        const nextLabel = renameCellName.trim()
        await containerRepo.updateShelf(shelfId, {
          unassignedLabel:
            nextLabel === DEFAULT_UNASSIGNED_CELL_LABEL ? undefined : nextLabel,
        })
      } else {
        await cellRepo.update(renameCellId, { name: renameCellName.trim() })
      }
      onSuccess?.()
    } catch (err) {
      console.error('Failed to rename cell:', err)
      setError('Не удалось изменить название ячейки')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteShelf = async () => {
    if (!deleteShelfId) return
    setLoading(true)
    setError('')
    try {
      await containerRepo.deleteShelf(deleteShelfId)
      if (deleteShelfId === shelfId) {
        await onDeleteShelf?.()
        handleClose()
        return
      }
      await loadZonesAndShelves()
      onSuccess?.()
    } catch (err) {
      console.error('Failed to delete shelf:', err)
      setError('Не удалось удалить стеллаж')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteCell = async () => {
    if (!deleteCellId) return
    setLoading(true)
    setError('')
    try {
      await cellRepo.delete(deleteCellId)
      onSuccess?.()
    } catch (err) {
      console.error('Failed to delete cell:', err)
      setError('Не удалось удалить ячейку')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ModularWindow open={open} onClose={handleClose}>
      <div className="flex flex-col gap-8 px-3 pt-8">
        <h2 className="px-3 text-modal-title font-medium text-accent-dark">Редактирование</h2>

        <div className="flex items-center gap-2 px-3">
          <EditModalTabButton active={tab === 'rename'} onClick={() => setTab('rename')}>
            Переименовать
          </EditModalTabButton>
          <EditModalTabButton active={tab === 'delete'} onClick={() => setTab('delete')}>
            Удалить
          </EditModalTabButton>
        </div>

        {tab === 'rename' ? (
          <>
            <div className="flex flex-col gap-5">
              <ItemFormField label="Изменить название стеллажа">
                <ItemFormSelect
                  value={renameZoneId}
                  onChange={handleRenameZoneChange}
                  options={zones.map((zone) => ({ value: zone.id, label: zone.name }))}
                />
                <ItemFormInput
                  value={renameShelfName}
                  onChange={setRenameShelfName}
                  placeholder="Например, A-1"
                />
              </ItemFormField>
              <ModularWindowStickyFooter>
                <EditModalActionButton disabled={loading} onClick={handleRenameShelf}>
                  {loading ? 'Сохранение…' : 'Изменить'}
                </EditModalActionButton>
              </ModularWindowStickyFooter>
            </div>

            <div className="flex flex-col gap-5">
              <ItemFormField label="Изменить название ячейки">
                <ItemFormSelect
                  value={renameCellId}
                  onChange={setRenameCellId}
                  options={cellOptions}
                  placeholder="Нет ячеек"
                />
                <ItemFormInput
                  value={renameCellName}
                  onChange={setRenameCellName}
                  placeholder="Например, A-1"
                />
              </ItemFormField>
              <ModularWindowStickyFooter>
                <EditModalActionButton
                  disabled={loading || !renameCellId}
                  onClick={handleRenameCell}
                >
                  {loading ? 'Сохранение…' : 'Изменить'}
                </EditModalActionButton>
              </ModularWindowStickyFooter>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-5">
              <ItemFormField label="Удалить стеллаж">
                <ItemFormSelect
                  value={deleteShelfId}
                  onChange={setDeleteShelfId}
                  options={allShelfOptions}
                  placeholder={allShelfOptions.length === 0 ? 'Нет стеллажей' : undefined}
                />
              </ItemFormField>
              <ModularWindowStickyFooter>
                <EditModalActionButton
                  variant="danger"
                  disabled={loading || !deleteShelfId}
                  onClick={handleDeleteShelf}
                >
                  {loading ? 'Удаление…' : 'Удалить'}
                </EditModalActionButton>
              </ModularWindowStickyFooter>
            </div>

            {cells.length > 0 && (
              <div className="flex flex-col gap-5">
                <ItemFormField label="Удалить ячейку">
                  <ItemFormSelect
                    value={deleteCellId}
                    onChange={setDeleteCellId}
                    options={deleteCellOptions}
                    placeholder="Нет ячеек"
                  />
                </ItemFormField>
                <ModularWindowStickyFooter>
                  <EditModalActionButton
                    variant="danger"
                    disabled={loading || !deleteCellId}
                    onClick={handleDeleteCell}
                  >
                    {loading ? 'Удаление…' : 'Удалить'}
                  </EditModalActionButton>
                </ModularWindowStickyFooter>
              </div>
            )}
          </>
        )}

        {error && <p className="px-3 text-sm text-danger">{error}</p>}
      </div>
    </ModularWindow>
  )
}
