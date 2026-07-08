import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import closeIcon from '@assets/icons/icon-close-sheet.svg'
import editIcon from '@assets/icons/icon-edit-sheet.svg'
import dividerIcon from '@assets/icons/icon-divider.svg'
import type { SetupContainer, SetupZone } from '@/pages/WarehouseCreatePage/types'

type RenameMode = 'warehouse' | 'shelf' | 'pallet'

interface RenameItem {
  zoneId: string
  containerId: string
  name: string
  unassigned?: boolean
}

interface WarehouseCreatePlacementRenameSheetProps {
  open: boolean
  mode: RenameMode
  warehouseName: string
  zones: SetupZone[]
  unassignedShelves: SetupContainer[]
  unassignedPallets: SetupContainer[]
  onClose: () => void
  onRenameWarehouse: (nextName: string) => void
  onRenameItem: (zoneId: string, containerId: string, nextName: string) => void
  onRenameUnassignedItem: (containerId: string, nextName: string) => void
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

export function WarehouseCreatePlacementRenameSheet({
  open,
  mode,
  warehouseName,
  zones,
  unassignedShelves,
  unassignedPallets,
  onClose,
  onRenameWarehouse,
  onRenameItem,
  onRenameUnassignedItem,
}: WarehouseCreatePlacementRenameSheetProps) {
  const [active, setActive] = useState<RenameItem | null>(null)
  const [nextName, setNextName] = useState('')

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

  const items = useMemo(() => {
    if (mode === 'warehouse') {
      return [{ zoneId: '', containerId: 'warehouse', name: warehouseName || 'Склад' }]
    }

    const isPallet = (name: string) => /^Паллета П-\d+$/i.test(name)
    const placedItems = zones.flatMap((zone) =>
      zone.containers
        .filter((container) => (mode === 'pallet' ? isPallet(container.name) : !isPallet(container.name)))
        .map((container) => ({
          zoneId: zone.id,
          containerId: container.id,
          name: container.name,
          unassigned: false,
        })),
    )
    const unassignedItems =
      mode === 'pallet'
        ? unassignedPallets.map((container) => ({
            zoneId: '',
            containerId: container.id,
            name: container.name,
            unassigned: true,
          }))
        : unassignedShelves.map((container) => ({
            zoneId: '',
            containerId: container.id,
            name: container.name,
            unassigned: true,
          }))

    return [...placedItems, ...unassignedItems]
  }, [mode, unassignedPallets, unassignedShelves, warehouseName, zones])

  if (!open) return null

  const startEdit = (item: RenameItem) => {
    setActive(item)
    setNextName(item.name)
  }

  const commit = () => {
    if (!active) return
    const trimmed = nextName.trim()
    if (!trimmed) return
    if (mode === 'warehouse') {
      onRenameWarehouse(trimmed)
    } else if (active.unassigned) {
      onRenameUnassignedItem(active.containerId, trimmed)
    } else {
      onRenameItem(active.zoneId, active.containerId, trimmed)
    }
    setActive(null)
    setNextName('')
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden">
      <button
        type="button"
        className="absolute inset-0 bg-black/20 animate-fade-in"
        onClick={onClose}
        aria-label="Закрыть"
      />

      <div className="relative w-full max-w-md rounded-t-[40px] bg-[#efefef] pb-safe animate-slide-up">
        <div className="flex justify-center pt-3 pb-5">
          <div className="h-1 w-[72px] rounded-[10px] bg-[#bababa]" />
        </div>

        <div className="flex max-h-[min(450px,calc(100dvh-4rem))] flex-col gap-[22px] overflow-y-auto overscroll-contain px-page pb-6">
          <MenuPill icon={closeIcon} label="Закрыть" onClick={onClose} />

          {active ? (
            <MenuGroup>
              <div className="p-[22px]">
                <p className="mb-2 text-sm font-medium text-accent-dark">
                  {mode === 'warehouse'
                    ? 'Переименовать склад'
                    : mode === 'pallet'
                      ? 'Переименовать паллету'
                      : 'Переименовать стеллаж'}
                </p>
                <input
                  type="text"
                  value={nextName}
                  onChange={(e) => setNextName(e.target.value)}
                  autoFocus
                  className="mb-3 h-[42px] w-full rounded-[20px] border border-[#e7e7e7] bg-white px-4 text-sm font-medium text-accent-dark outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={commit}
                    className="h-[38px] rounded-[20px] bg-accent-dark px-4 text-sm font-medium text-white"
                  >
                    Сохранить
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActive(null)
                      setNextName('')
                    }}
                    className="h-[38px] rounded-[20px] bg-surface-muted px-4 text-sm font-medium text-accent-dark"
                  >
                    Отмена
                  </button>
                </div>
              </div>
            </MenuGroup>
          ) : (
            <MenuGroup>
              {items.length > 0 ? (
                items.map((item, index) => (
                  <div key={item.containerId}>
                    {index > 0 && (
                      <div className="px-[22px]">
                        <img src={dividerIcon} alt="" className="h-px w-full" aria-hidden />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="flex h-[42px] w-full items-center gap-3 px-[22px] text-left active:bg-surface-muted/50 transition-colors"
                    >
                      <img src={editIcon} alt="" className="size-[14px] shrink-0" aria-hidden />
                      <span className="min-w-0 truncate text-sm font-medium text-accent-dark">
                        {mode === 'warehouse'
                          ? `Переименовать склад ${item.name}`
                          : `Переименовать ${item.name}`}
                      </span>
                    </button>
                  </div>
                ))
              ) : (
                <p className="px-[22px] py-4 text-sm text-[#8c8c8c]">Нет элементов для переименования</p>
              )}
            </MenuGroup>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
