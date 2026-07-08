import { type ReactNode, useEffect } from 'react'
import { createPortal } from 'react-dom'
import closeIcon from '@assets/icons/icon-close-sheet.svg'
import editIcon from '@assets/icons/icon-edit-sheet.svg'
import addIcon from '@assets/icons/icon-add-plus.svg'
import dividerIcon from '@assets/icons/icon-divider.svg'
import type { WarehouseType } from '@/entities/warehouse'
import { cn } from '@/shared/lib/cn'

interface WarehouseCreatePlacementEditSheetProps {
  open: boolean
  type: WarehouseType
  mode?: 'rename' | 'add' | 'all'
  onClose: () => void
  onAddZone?: () => void
  onRenameWarehouse?: () => void
  onRenameContainer?: () => void
  onRenamePallet?: () => void
  onRenameCell?: () => void
  onAddContainer?: () => void
  onAddPallet?: () => void
  onAddCell?: () => void
  onAddItem?: () => void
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

function MenuGroupItem({
  icon,
  label,
  onClick,
  divider,
}: {
  icon: string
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
        className="flex h-[42px] w-full items-center gap-4 px-[22px] text-left text-sm font-medium text-accent-dark active:bg-surface-muted/50 transition-colors"
      >
        <img src={icon} alt="" className="size-[14px] shrink-0" aria-hidden />
        <span className="min-w-0 truncate">{label}</span>
      </button>
    </>
  )
}

function MenuGroup({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[30px] border border-[#e7e7e7] bg-white">
      {children}
    </div>
  )
}

export function WarehouseCreatePlacementEditSheet({
  open,
  type,
  mode = 'all',
  onClose,
  onAddZone,
  onRenameWarehouse,
  onRenameContainer,
  onRenamePallet,
  onRenameCell,
  onAddContainer,
  onAddPallet,
  onAddCell,
  onAddItem,
}: WarehouseCreatePlacementEditSheetProps) {
  const isShelves = type === 'shelves'
  const showRename = mode === 'rename' || mode === 'all'
  const showAdd = mode === 'add' || mode === 'all'
  const containerRenameLabel = isShelves ? 'Переименовать стеллаж' : 'Переименовать коробку'
  const containerAddLabel = isShelves ? 'Добавить стеллаж' : 'Добавить коробку'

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

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden"
      data-node-id="148:540"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/20 animate-fade-in"
        onClick={onClose}
        aria-label="Закрыть"
        data-node-id="148:623"
      />

      <div
        className={cn(
          'relative w-full max-w-md rounded-t-[40px] bg-[#efefef]',
          'pb-safe animate-slide-up',
        )}
        data-node-id="148:624"
      >
        <div className="flex justify-center pt-3 pb-5" data-node-id="148:626">
          <div className="h-1 w-[72px] rounded-[10px] bg-[#bababa]" />
        </div>

        <div className="flex max-h-[min(450px,calc(100dvh-4rem))] flex-col gap-[22px] overflow-y-auto overscroll-contain px-page pb-6">
          <div data-node-id="148:634">
            <MenuPill icon={closeIcon} label="Закрыть" onClick={onClose} />
          </div>

          {showRename &&
            (onRenameWarehouse || onRenameContainer || onRenamePallet || onRenameCell) && (
              <MenuGroup>
                {onRenameWarehouse && (
                  <MenuGroupItem
                    icon={editIcon}
                    label="Переименовать склад"
                    onClick={onRenameWarehouse}
                  />
                )}
                {onRenameContainer && (
                  <MenuGroupItem
                    icon={editIcon}
                    label={containerRenameLabel}
                    onClick={onRenameContainer}
                    divider={Boolean(onRenameWarehouse)}
                  />
                )}
                {isShelves && onRenamePallet && (
                  <MenuGroupItem
                    icon={editIcon}
                    label="Переименовать паллету"
                    onClick={onRenamePallet}
                    divider={Boolean(onRenameWarehouse || onRenameContainer)}
                  />
                )}
                {isShelves && onRenameCell && (
                  <MenuGroupItem
                    icon={editIcon}
                    label="Переименовать ячейку"
                    onClick={onRenameCell}
                    divider={Boolean(onRenameWarehouse || onRenameContainer || onRenamePallet)}
                  />
                )}
              </MenuGroup>
            )}

          {showAdd &&
            (onAddZone || onAddContainer || onAddPallet || onAddCell || onAddItem) && (
              <MenuGroup>
                {onAddZone && (
                  <MenuGroupItem icon={addIcon} label="Добавить зону" onClick={onAddZone} />
                )}
                {onAddContainer && (
                  <MenuGroupItem
                    icon={addIcon}
                    label={containerAddLabel}
                    onClick={onAddContainer}
                    divider={Boolean(onAddZone)}
                  />
                )}
                {isShelves && onAddPallet && (
                  <MenuGroupItem
                    icon={addIcon}
                    label="Добавить паллету"
                    onClick={onAddPallet}
                    divider={Boolean(onAddZone || onAddContainer)}
                  />
                )}
                {isShelves && onAddCell && (
                  <MenuGroupItem
                    icon={addIcon}
                    label="Добавить ячейку"
                    onClick={onAddCell}
                    divider={Boolean(onAddZone || onAddContainer || onAddPallet)}
                  />
                )}
                {onAddItem && (
                  <MenuGroupItem
                    icon={addIcon}
                    label="Добавить товар"
                    onClick={onAddItem}
                    divider={Boolean(
                      onAddZone || onAddContainer || onAddPallet || (isShelves && onAddCell),
                    )}
                  />
                )}
              </MenuGroup>
            )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
