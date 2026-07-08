import { type ReactNode, useEffect } from 'react'
import { createPortal } from 'react-dom'
import closeIcon from '@assets/icons/icon-close-sheet.svg'
import deleteBinIcon from '@assets/icons/icon-delete-bin-sheet.svg'
import dividerIcon from '@assets/icons/icon-divider.svg'
import type { WarehouseType } from '@/entities/warehouse'
import type { SetupContainer, SetupZone } from '@/pages/WarehouseCreatePage/types'

interface WarehouseCreatePlacementRemoveSheetProps {
  open: boolean
  type: WarehouseType
  zones: SetupZone[]
  unassignedShelves: SetupContainer[]
  unassignedPallets: SetupContainer[]
  onClose: () => void
  onRemoveZone?: (zoneId: string) => void
  onRemoveContainer?: (zoneId: string, containerId: string) => void
  onRemoveUnassignedShelf?: (containerId: string) => void
  onRemoveUnassignedPallet?: (containerId: string) => void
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
  divider,
}: {
  label: string
  onClick?: () => void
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
        className="flex h-[42px] w-full items-center gap-3 px-[22px] text-left active:bg-[#CF2F2F]/5 transition-colors"
      >
        <img src={deleteBinIcon} alt="" className="h-[14px] w-[14px] shrink-0" aria-hidden />
        <span className="min-w-0 truncate text-sm font-medium text-[#CF2F2F]">{label}</span>
      </button>
    </>
  )
}

export function WarehouseCreatePlacementRemoveSheet({
  open,
  type,
  zones,
  unassignedShelves,
  unassignedPallets,
  onClose,
  onRemoveZone,
  onRemoveContainer,
  onRemoveUnassignedShelf,
  onRemoveUnassignedPallet,
}: WarehouseCreatePlacementRemoveSheetProps) {
  const zoneItems = zones.map((zone, index) => ({
    id: zone.id,
    label: zone.name.trim() || `Зона ${index + 1}`,
  }))
  const containerItems = zones.flatMap((zone) =>
    zone.containers.map((container) => ({
      id: container.id,
      zoneId: zone.id,
      label: container.name,
      unassigned: false,
    })),
  )
  const palletItems = [
    ...containerItems.filter((item) => /паллет/i.test(item.label)),
    ...unassignedPallets.map((container) => ({
      id: container.id,
      label: container.name,
      unassigned: true,
    })),
  ]
  const shelfItems =
    type === 'shelves'
      ? [
          ...containerItems.filter((item) => !/паллет/i.test(item.label)),
          ...unassignedShelves.map((container) => ({
            id: container.id,
            label: container.name,
            unassigned: true,
          })),
        ]
      : [
          ...containerItems,
          ...unassignedShelves.map((container) => ({
            id: container.id,
            label: container.name,
            unassigned: true,
          })),
        ]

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

  if (!open) return null

  const renderCategory = (
    title: string | null,
    items: Array<{ id: string; label: string; zoneId?: string; unassigned?: boolean }>,
    onDelete: (item: { id: string; label: string; zoneId?: string; unassigned?: boolean }) => void,
  ) => {
    if (items.length === 0) return null

    return (
      <MenuGroup>
        {items.map((item, index) => (
          <MenuGroupItem
            key={`${title ?? 'group'}-${item.id}`}
            label={`Удалить ${item.label}`}
            onClick={() => onDelete(item)}
            divider={index > 0}
          />
        ))}
      </MenuGroup>
    )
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

          {renderCategory('зону', zoneItems, (item) => {
            onRemoveZone?.(item.id)
          })}
          {renderCategory(
            type === 'shelves' ? 'стеллаж' : 'коробку',
            shelfItems,
            (item) => {
              if (item.unassigned) {
                onRemoveUnassignedShelf?.(item.id)
              } else if (item.zoneId) {
                onRemoveContainer?.(item.zoneId, item.id)
              }
            },
          )}
          {renderCategory('паллету', palletItems, (item) => {
            if (item.unassigned) {
              onRemoveUnassignedPallet?.(item.id)
            } else if (item.zoneId) {
              onRemoveContainer?.(item.zoneId, item.id)
            }
          })}
        </div>
      </div>
    </div>,
    document.body,
  )
}
