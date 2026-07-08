import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import closeIcon from '@assets/icons/icon-close-sheet.svg'
import deleteBinIcon from '@assets/icons/icon-delete-bin-sheet.svg'
import dividerIcon from '@assets/icons/icon-divider.svg'
import type { Box, Shelf } from '@/entities/container'
import { isPalletContainerName } from '@/entities/container'
import type { Zone } from '@/entities/zone'
import {
  useCellRepo,
  useContainerRepo,
  useZoneRepo,
} from '@/shared/hooks/useRepositories'
import { cn } from '@/shared/lib/cn'

export type WarehouseDeletePickerMode = 'zone' | 'shelf' | 'pallet' | 'cell'

interface WarehouseDeletePickerSheetProps {
  open: boolean
  mode: WarehouseDeletePickerMode
  isBoxes: boolean
  zones: Zone[]
  containersByZone: Record<string, (Shelf | Box)[]>
  onClose: () => void
  onDeleted?: () => void
}

function MenuPill({
  icon,
  label,
  onClick,
}: {
  icon: string
  label: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-[42px] w-full items-center gap-4 rounded-[30px] border border-[#e7e7e7] bg-white px-[22px] text-left text-sm font-medium text-accent-dark active:opacity-70 transition-opacity"
    >
      <img src={icon} alt="" className="size-[14px] shrink-0" aria-hidden />
      <span className="min-w-0 truncate">{label}</span>
    </button>
  )
}

function MenuGroup({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[30px] border border-[#e7e7e7] bg-white">
      {children}
    </div>
  )
}

function MenuGroupItem({
  label,
  onClick,
  disabled,
  divider,
}: {
  label: string
  onClick?: () => void
  disabled?: boolean
  divider?: boolean
}) {
  return (
    <>
      {divider && (
        <div className="px-[22px]">
          <img src={dividerIcon} alt="" className="h-px w-full" aria-hidden />
        </div>
      )}
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={cn(
          'flex h-[42px] w-full items-center gap-3 px-[22px] text-left active:bg-[#CF2F2F]/5 transition-colors',
          'disabled:opacity-40',
        )}
      >
        <img src={deleteBinIcon} alt="" className="h-[14px] w-[14px] shrink-0" aria-hidden />
        <span className="min-w-0 truncate text-sm font-medium text-[#CF2F2F]">{label}</span>
      </button>
    </>
  )
}

export function WarehouseDeletePickerSheet({
  open,
  mode,
  isBoxes,
  zones,
  containersByZone,
  onClose,
  onDeleted,
}: WarehouseDeletePickerSheetProps) {
  const zoneRepo = useZoneRepo()
  const containerRepo = useContainerRepo()
  const cellRepo = useCellRepo()

  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [cellItems, setCellItems] = useState<Array<{ id: string; shelfId: string; label: string }>>(
    [],
  )

  const zoneItems = useMemo(
    () => zones.map((zone) => ({ id: zone.id, label: zone.name })),
    [zones],
  )

  const shelfItems = useMemo(
    () =>
      zones.flatMap((zone) =>
        (containersByZone[zone.id] ?? [])
          .filter((container) => isBoxes || !isPalletContainerName(container.name))
          .map((container) => ({
            id: container.id,
            label: container.name,
          })),
      ),
    [zones, containersByZone, isBoxes],
  )

  const palletItems = useMemo(
    () =>
      zones.flatMap((zone) =>
        (containersByZone[zone.id] ?? [])
          .filter((container) => isPalletContainerName(container.name))
          .map((container) => ({
            id: container.id,
            label: container.name,
          })),
      ),
    [zones, containersByZone],
  )

  useEffect(() => {
    if (!open) {
      setDeletingId(null)
      setError('')
      setCellItems([])
      return
    }
  }, [open])

  useEffect(() => {
    if (!open || mode !== 'cell') {
      setCellItems([])
      return
    }

    let cancelled = false

    const shelfContainers = zones.flatMap((zone) =>
      (containersByZone[zone.id] ?? [])
        .filter((container) => !isPalletContainerName(container.name))
        .map((container) => ({ id: container.id })),
    )

    void Promise.all(
      shelfContainers.map(async (shelf) => {
        const cells = await cellRepo.getByShelf(shelf.id)
        return cells.map((cell) => ({
          id: cell.id,
          shelfId: shelf.id,
          label: cell.name,
        }))
      }),
    ).then((groups) => {
      if (!cancelled) setCellItems(groups.flat())
    })

    return () => {
      cancelled = true
    }
  }, [open, mode, zones, containersByZone, cellRepo])

  useEffect(() => {
    if (!open) return

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  const runDelete = async (id: string, action: () => Promise<void>) => {
    setDeletingId(id)
    setError('')

    try {
      await action()
      onDeleted?.()
      if (mode === 'cell') {
        setCellItems((items) => items.filter((item) => item.id !== id))
      }
      setDeletingId(null)
    } catch {
      setError('Не удалось выполнить удаление')
      setDeletingId(null)
    }
  }

  const renderCategory = (
    items: Array<{ id: string; label: string }>,
    onDelete: (item: { id: string; label: string }) => void,
  ) => {
    if (items.length === 0) return null

    return (
      <MenuGroup>
        {items.map((item, index) => (
          <MenuGroupItem
            key={item.id}
            label={`Удалить ${item.label}`}
            onClick={() => onDelete(item)}
            disabled={deletingId !== null}
            divider={index > 0}
          />
        ))}
      </MenuGroup>
    )
  }

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden"
      data-node-id="180:3"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/20 animate-fade-in"
        onClick={onClose}
        aria-label="Закрыть"
        data-node-id="180:86"
      />

      <div
        className="relative w-full max-w-md rounded-t-[40px] bg-[#efefef] pb-safe animate-slide-up"
        data-node-id="180:141"
      >
        <div className="flex justify-center pt-3 pb-5" data-node-id="180:143">
          <div className="h-1 w-[72px] rounded-[10px] bg-[#bababa]" />
        </div>

        <div className="flex max-h-[min(514px,calc(100dvh-4rem))] flex-col gap-[22px] overflow-y-auto overscroll-contain px-page pb-6">
          <MenuPill icon={closeIcon} label="Закрыть" onClick={onClose} />

          {mode === 'zone' &&
            renderCategory(zoneItems, (item) =>
              void runDelete(item.id, () => zoneRepo.delete(item.id)),
            )}

          {mode === 'shelf' &&
            renderCategory(shelfItems, (item) =>
              void runDelete(item.id, () =>
                isBoxes
                  ? containerRepo.deleteBox(item.id)
                  : containerRepo.deleteShelf(item.id),
              ),
            )}

          {mode === 'pallet' &&
            renderCategory(palletItems, (item) =>
              void runDelete(item.id, () => containerRepo.deleteShelf(item.id)),
            )}

          {mode === 'cell' &&
            renderCategory(cellItems, (item) =>
              void runDelete(item.id, () => cellRepo.delete(item.id)),
            )}

          {error && <p className="px-1 text-sm text-danger">{error}</p>}
        </div>
      </div>
    </div>,
    document.body,
  )
}
