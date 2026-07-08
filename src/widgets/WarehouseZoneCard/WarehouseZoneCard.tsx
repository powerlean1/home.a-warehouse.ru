import zoneIcon from '@assets/icons/icon-zone-warehouse.svg'
import shelfIcon from '@assets/icons/icon-shelf.svg'
import palletIcon from '@assets/icons/icon-pallet.svg'
import boxIcon from '@assets/icons/icon-cell-box.svg'
import chevronIcon from '@assets/icons/icon-chevron-down.svg'
import dividerIcon from '@assets/icons/icon-divider.svg'
import { isPalletContainerName } from '@/entities/container'
import { cn } from '@/shared/lib/cn'

const CONTAINER_ICON_CLASS = 'h-[24px] w-[24px] shrink-0 object-contain'

function getContainerIcon(name: string, variant: 'shelves' | 'boxes') {
  if (variant === 'boxes') return boxIcon
  return isPalletContainerName(name) ? palletIcon : shelfIcon
}

interface ContainerRow {
  id: string
  name: string
  itemCount?: number
}

function ItemCountBadge({ count }: { count: number }) {
  return (
    <span className="shrink-0 text-[20px] font-medium text-[rgba(44,44,44,0.5)]">x{count}</span>
  )
}

interface WarehouseZoneCardProps {
  name: string
  containers: ContainerRow[]
  expanded: boolean
  emptyLabel?: string
  variant?: 'shelves' | 'boxes'
  highlighted?: boolean
  highlightedContainerId?: string | null
  onToggle: () => void
  onContainerClick: (containerId: string) => void
}

export function WarehouseZoneCard({
  name,
  containers,
  expanded,
  emptyLabel = 'Нет стеллажей',
  variant = 'shelves',
  highlighted = false,
  highlightedContainerId = null,
  onToggle,
  onContainerClick,
}: WarehouseZoneCardProps) {
  const expandable = containers.length > 0
  const isExpanded = expandable && expanded

  const headerClassName =
    'flex h-[62px] w-full items-center gap-4 px-5' +
    (expandable ? ' active:bg-surface-muted/50 transition-colors' : '')

  return (
    <div
      className={cn(
        'overflow-hidden rounded-[25px] border border-[#dadada] bg-surface-elevated shadow-[0_0_2px_rgba(0,0,0,0.05)]',
        highlighted && 'border-primary ring-2 ring-primary/30 bg-primary/5',
      )}
    >
      {expandable ? (
        <button type="button" onClick={onToggle} className={headerClassName}>
          <img src={zoneIcon} alt="" className="h-[26px] w-[26px] shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-left text-lg font-medium text-accent-dark">
            {name}
          </span>
          <img
            src={chevronIcon}
            alt=""
            className={cn('h-5 w-5 shrink-0 transition-transform', isExpanded && 'rotate-180')}
            aria-hidden
          />
        </button>
      ) : (
        <div className={headerClassName}>
          <img src={zoneIcon} alt="" className="h-[26px] w-[26px] shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-left text-lg font-medium text-accent-dark">
            {name}
          </span>
        </div>
      )}

      {!expandable && <p className="px-5 pb-3 text-sm text-text-muted">{emptyLabel}</p>}

      {isExpanded && (
        <div className="pb-2">
          {containers.map((container) => {
            const isHighlighted = container.id === highlightedContainerId

            return (
              <div key={container.id} className={cn(isHighlighted && 'px-3')}>
                <div className={cn(!isHighlighted && 'px-[22px]')}>
                  <img src={dividerIcon} alt="" className="h-px w-full" aria-hidden />
                </div>
                <button
                  type="button"
                  onClick={() => onContainerClick(container.id)}
                  className={cn(
                    'flex h-[62px] w-full items-center gap-4 px-5 active:bg-surface-muted/50 transition-colors',
                    isHighlighted && 'rounded-[20px] bg-primary/10 ring-2 ring-inset ring-primary/40',
                  )}
                >
                  <img
                    src={getContainerIcon(container.name, variant)}
                    alt=""
                    className={CONTAINER_ICON_CLASS}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1 truncate text-left text-lg font-medium text-accent-dark">
                    {container.name}
                  </span>
                  {(container.itemCount ?? 0) > 1 && (
                    <ItemCountBadge count={container.itemCount!} />
                  )}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
