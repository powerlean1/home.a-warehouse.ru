import cellIcon from '@assets/icons/icon-cell-box.svg'
import chevronIcon from '@assets/icons/icon-chevron-down.svg'
import dividerIcon from '@assets/icons/icon-divider.svg'
import { ItemPhotoThumb } from '@/shared/ui/ItemPhotoThumb'
import { cn } from '@/shared/lib/cn'

export interface ContainerCellItem {
  id: string
  name: string
  subtitle?: string
  photo?: string
  quantity?: number
}

function ItemCountBadge({ count }: { count: number }) {
  return (
    <span className="shrink-0 text-[20px] font-medium text-[rgba(44,44,44,0.5)]">x{count}</span>
  )
}

function ExpandToggle({ expanded }: { expanded: boolean }) {
  return (
    <img
      src={chevronIcon}
      alt=""
      className={cn('h-[26px] w-[26px] shrink-0 transition-transform', !expanded && 'rotate-180')}
      aria-hidden
    />
  )
}

interface ContainerCellCardProps {
  name: string
  items: ContainerCellItem[]
  expanded: boolean
  onToggle: () => void
  onItemClick: (itemId: string) => void
}

export function ContainerCellCard({
  name,
  items,
  expanded,
  onToggle,
  onItemClick,
}: ContainerCellCardProps) {
  const isExpanded = expanded

  const headerClassName =
    'flex h-[62px] w-full items-center gap-4 px-[22px] active:bg-surface-muted/50 transition-colors'

  return (
    <div className="overflow-hidden rounded-[25px] border border-[#dadada] bg-surface-elevated shadow-[0_0_2px_rgba(0,0,0,0.05)]">
      <button type="button" onClick={onToggle} className={headerClassName}>
        <img src={cellIcon} alt="" className="h-[26px] w-[26px] shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-left text-card-title font-medium text-accent-dark">
          {name}
        </span>
        <ExpandToggle expanded={isExpanded} />
      </button>

      {isExpanded &&
        items.map((item) => (
          <div key={item.id}>
            <div className="px-[22px]">
              <img src={dividerIcon} alt="" className="h-px w-full" aria-hidden />
            </div>
            <button
              type="button"
              onClick={() => onItemClick(item.id)}
              className="flex min-h-[53px] w-full items-center gap-[22px] px-[22px] py-2 active:bg-surface-muted/50 transition-colors"
            >
              <ItemPhotoThumb
                photo={item.photo}
                className="h-[26px] w-[26px] rounded-[7px]"
              />
              <div className="min-w-0 flex-1 text-left">
                <p className="truncate text-card-title font-medium leading-normal text-accent-dark">
                  {item.name}
                </p>
                {item.subtitle && (
                  <p className="truncate text-[14px] font-medium leading-normal text-[rgba(44,44,44,0.5)]">
                    {item.subtitle}
                  </p>
                )}
              </div>
              {(item.quantity ?? 1) > 1 && <ItemCountBadge count={item.quantity!} />}
            </button>
          </div>
        ))}
    </div>
  )
}
