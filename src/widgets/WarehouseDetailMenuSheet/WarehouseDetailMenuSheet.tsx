import { type ReactNode, useEffect } from 'react'
import { createPortal } from 'react-dom'
import closeIcon from '@assets/icons/icon-close-sheet.svg'
import editIcon from '@assets/icons/icon-edit-sheet.svg'
import exportIcon from '@assets/icons/icon-export-upload-sheet.svg'
import importIcon from '@assets/icons/icon-import-download-sheet.svg'
import deleteIcon from '@assets/icons/icon-delete-bin-sheet.svg'
import dividerIcon from '@assets/icons/icon-divider.svg'
import { cn } from '@/shared/lib/cn'

interface WarehouseDetailMenuSheetProps {
  open: boolean
  isBoxes?: boolean
  showContainerQr?: boolean
  showCellQr?: boolean
  onClose: () => void
  onRename?: () => void
  onDownloadContainerQr?: () => void
  onDownloadCellQr?: () => void
  onExport?: () => void
  onImport?: () => void
  onDeleteZone?: () => void
  onDeleteShelf?: () => void
  onDeletePallet?: () => void
  onDeleteCell?: () => void
  onDeleteWarehouse?: () => void
}

interface MenuPillProps {
  icon: string
  label: string
  onClick?: () => void
  danger?: boolean
}

function MenuPill({ icon, label, onClick, danger }: MenuPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex h-[42px] w-full items-center gap-4 rounded-[30px] border border-[#e7e7e7] bg-white px-[22px]',
        'text-left text-sm font-medium active:opacity-70 transition-opacity',
        danger ? 'text-[#cf2f2f]' : 'text-accent-dark',
      )}
    >
      <img src={icon} alt="" className="size-[14px] shrink-0" aria-hidden />
      <span className="min-w-0 truncate">{label}</span>
    </button>
  )
}

interface MenuGroupItemProps {
  icon: string
  label: string
  onClick?: () => void
  danger?: boolean
  divider?: boolean
}

function MenuGroupItem({ icon, label, onClick, danger, divider }: MenuGroupItemProps) {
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
        className={cn(
          'flex h-[42px] w-full items-center gap-4 px-[22px]',
          'text-left text-sm font-medium active:bg-surface-muted/50 transition-colors',
          danger ? 'text-[#cf2f2f]' : 'text-accent-dark',
        )}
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

export function WarehouseDetailMenuSheet({
  open,
  isBoxes = false,
  showContainerQr = false,
  showCellQr = false,
  onClose,
  onRename,
  onDownloadContainerQr,
  onDownloadCellQr,
  onExport,
  onImport,
  onDeleteZone,
  onDeleteShelf,
  onDeletePallet,
  onDeleteCell,
  onDeleteWarehouse,
}: WarehouseDetailMenuSheetProps) {
  const runAction = (action?: () => void) => {
    onClose()
    action?.()
  }

  const containerQrLabel = isBoxes ? 'Скачать QR коробок' : 'Скачать QR стеллажей/паллет'
  const deleteContainerLabel = isBoxes ? 'Удалить коробку' : 'Удалить стеллаж'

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
      data-node-id="190:299"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/20 animate-fade-in"
        onClick={onClose}
        aria-label="Закрыть меню"
        data-node-id="190:407"
      />

      <div
        className={cn(
          'relative w-full max-w-md rounded-t-[40px] bg-[#efefef]',
          'pb-safe animate-slide-up',
        )}
        data-node-id="190:408"
      >
        <div className="flex justify-center pt-3 pb-5" data-node-id="190:410">
          <div className="h-1 w-[72px] rounded-[10px] bg-[#bababa]" />
        </div>

        <div className="flex max-h-[min(720px,calc(100dvh-3rem))] flex-col gap-[22px] overflow-y-auto overscroll-contain px-page pb-6">
          <MenuPill icon={closeIcon} label="Закрыть" onClick={onClose} />

          <MenuPill
            icon={editIcon}
            label="Переименовать склад"
            onClick={() => runAction(onRename)}
          />

          {(showContainerQr || showCellQr) && (
            <MenuGroup>
              {showContainerQr && (
                <MenuGroupItem
                  icon={exportIcon}
                  label={containerQrLabel}
                  onClick={() => runAction(onDownloadContainerQr)}
                />
              )}
              {showCellQr && (
                <MenuGroupItem
                  icon={importIcon}
                  label="Скачать QR ячеек"
                  onClick={() => runAction(onDownloadCellQr)}
                  divider
                />
              )}
            </MenuGroup>
          )}

          <MenuGroup>
            <MenuGroupItem
              icon={exportIcon}
              label="Экспортировать данные"
              onClick={() => runAction(onExport)}
            />
            <MenuGroupItem
              icon={importIcon}
              label="Импортировать данные"
              onClick={() => runAction(onImport)}
              divider
            />
          </MenuGroup>

          <MenuGroup>
            <MenuGroupItem
              icon={deleteIcon}
              label="Удалить зону"
              onClick={() => runAction(onDeleteZone)}
              danger
            />
            <MenuGroupItem
              icon={deleteIcon}
              label={deleteContainerLabel}
              onClick={() => runAction(onDeleteShelf)}
              danger
              divider
            />
            {!isBoxes && (
              <MenuGroupItem
                icon={deleteIcon}
                label="Удалить паллету"
                onClick={() => runAction(onDeletePallet)}
                danger
                divider
              />
            )}
            {!isBoxes && (
              <MenuGroupItem
                icon={deleteIcon}
                label="Удалить ячейку"
                onClick={() => runAction(onDeleteCell)}
                danger
                divider
              />
            )}
          </MenuGroup>

          <MenuPill
            icon={deleteIcon}
            label="Удалить склад"
            onClick={() => runAction(onDeleteWarehouse)}
            danger
          />
        </div>
      </div>
    </div>,
    document.body,
  )
}
