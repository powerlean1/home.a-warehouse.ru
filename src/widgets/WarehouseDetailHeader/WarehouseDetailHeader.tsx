import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'
import menuIcon from '@assets/icons/icon-menu-horizontal.svg'
import voiceScanIcon from '@assets/icons/icon-voice-scan.svg'
import addIcon from '@assets/icons/icon-add-plus.svg'

interface WarehouseDetailHeaderProps {
  onBack: () => void
  onScan?: () => void
  onMenu?: () => void
  onAdd?: () => void
}

export function WarehouseDetailHeader({ onBack, onScan, onMenu, onAdd }: WarehouseDetailHeaderProps) {
  const hasRightControls = Boolean(onAdd || onScan || onMenu)

  return (
    <div className="flex items-center justify-between" data-node-id="6:5852">
      <button
        type="button"
        onClick={onBack}
        aria-label="Вернуться назад"
        className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
        data-node-id="6:5854"
      >
        <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
      </button>

      {hasRightControls && (
        <div
          className="flex h-[52px] min-w-[5.625rem] shrink-0 items-center justify-between rounded-[30px] border border-border-soft bg-surface-muted px-4 min-[360px]:px-[18px] shadow-[0_0_2px_rgba(0,0,0,0.05)]"
          data-node-id="144:12"
        >
        {onAdd ? (
          <button
            type="button"
            onClick={onAdd}
            aria-label="Добавить"
            className="flex size-4 shrink-0 items-center justify-center active:scale-95 transition-transform"
            data-node-id="144:21"
          >
            <img src={addIcon} alt="" className="size-4" aria-hidden />
          </button>
        ) : onScan ? (
          <button
            type="button"
            onClick={onScan}
            aria-label="Сканировать QR-код"
            className="flex size-4 shrink-0 items-center justify-center active:scale-95 transition-transform"
            data-node-id="144:21"
          >
            <img src={voiceScanIcon} alt="" className="size-4" aria-hidden />
          </button>
        ) : null}

        {onMenu && (
          <button
            type="button"
            aria-label="Меню"
            onClick={onMenu}
            className="flex h-[5px] w-4 shrink-0 items-center justify-center active:scale-95 transition-transform"
            data-node-id="144:15"
          >
            <img src={menuIcon} alt="" className="h-[5px] w-4" aria-hidden />
          </button>
        )}
        </div>
      )}
    </div>
  )
}
