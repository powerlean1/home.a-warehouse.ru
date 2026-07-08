import pinIcon from '@assets/icons/icon-pin-toolbar.svg'
import addIcon from '@assets/icons/icon-add-plus.svg'
import { cn } from '@/shared/lib/cn'

interface HomeBottomToolbarProps {
  onPin?: () => void
  onAdd?: () => void
  className?: string
}

export function HomeBottomToolbar({ onPin, onAdd, className }: HomeBottomToolbarProps) {
  return (
    <div
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-page pb-safe',
        className,
      )}
    >
      <div className="pointer-events-auto mb-6 flex h-[52px] min-w-[8.875rem] items-center justify-between rounded-[30px] border border-[#f2f2f2] bg-[rgba(217,217,217,0.1)] px-8 shadow-[0_0_4px_rgba(0,0,0,0.05)] backdrop-blur-[12.5px]">
        <button
          type="button"
          onClick={onPin}
          aria-label="Поиск"
          className="flex size-6 items-center justify-center active:scale-95 transition-transform"
        >
          <img src={pinIcon} alt="" className="size-6" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onAdd}
          aria-label="Создать склад"
          className="flex size-[22px] items-center justify-center active:scale-95 transition-transform"
        >
          <img src={addIcon} alt="" className="size-[22px]" aria-hidden />
        </button>
      </div>
    </div>
  )
}
