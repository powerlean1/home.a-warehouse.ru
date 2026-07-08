import type { ReactNode } from 'react'
import warehouseIcon from '@assets/icons/icon-warehouse.svg'
import shelfIcon from '@assets/icons/icon-shelf.svg'
import palletIcon from '@assets/icons/icon-pallet.svg'
import boxIcon from '@assets/icons/icon-cell-box.svg'
import dividerIcon from '@assets/icons/icon-divider.svg'
import { isPalletContainerName } from '@/entities/container'
import type { SetupContainer } from '@/pages/WarehouseCreatePage/types'
import type { WarehouseType } from '@/entities/warehouse'
import { cn } from '@/shared/lib/cn'

const CONTAINER_ICON_CLASS = 'h-[24px] w-[24px] shrink-0 object-contain'

function getContainerIcon(name: string, containerType: WarehouseType) {
  if (containerType === 'boxes') return boxIcon
  return isPalletContainerName(name) ? palletIcon : shelfIcon
}

interface WarehouseSetupZoneCardProps {
  name: string
  containers: SetupContainer[]
  containerType: WarehouseType
  canAdd: boolean
  editMode?: boolean
  onAdd: () => void
  onRemove: (containerId: string) => void
}

function ActionButton({
  label,
  variant,
  onClick,
  disabled,
}: {
  label: string
  variant: 'add' | 'remove'
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'btn-zone-action transition-opacity active:opacity-70 disabled:opacity-40',
        variant === 'add' ? 'bg-accent-dark text-white' : 'bg-surface-muted text-accent-dark',
      )}
    >
      {label}
    </button>
  )
}

function ZoneRow({
  icon,
  label,
  action,
  iconClassName = 'h-[26px] w-[26px]',
}: {
  icon: string
  label: string
  action: ReactNode
  iconClassName?: string
}) {
  return (
    <div className="flex h-[62px] items-center gap-4 px-5">
      <img src={icon} alt="" className={cn(iconClassName, 'shrink-0')} aria-hidden />
      <span className="min-w-0 flex-1 truncate text-card-title font-medium text-accent-dark">
        {label}
      </span>
      {action}
    </div>
  )
}

export function WarehouseSetupZoneCard({
  name,
  containers,
  containerType,
  canAdd,
  editMode = false,
  onAdd,
  onRemove,
}: WarehouseSetupZoneCardProps) {
  const borderClass = editMode ? 'border-[#f6f6f6]' : 'border-[#dadada]'
  const addButton = (
    <ActionButton label="Добавить" variant="add" onClick={onAdd} disabled={!canAdd} />
  )

  if (containers.length === 0) {
    return (
      <div className={cn('rounded-[25px] border bg-surface shadow-[0_0_2px_rgba(0,0,0,0.05)]', borderClass)}>
        <ZoneRow icon={warehouseIcon} label={name} action={addButton} />
      </div>
    )
  }

  return (
    <div className={cn('overflow-hidden rounded-[25px] border bg-surface shadow-[0_0_2px_rgba(0,0,0,0.05)]', borderClass)}>
      <ZoneRow icon={warehouseIcon} label={name} action={addButton} />

      {containers.map((container) => (
        <div key={container.id}>
          <div className="px-[22px]">
            <img src={dividerIcon} alt="" className="h-px w-full" aria-hidden />
          </div>
          <ZoneRow
            icon={getContainerIcon(container.name, containerType)}
            label={container.name}
            iconClassName={CONTAINER_ICON_CLASS}
            action={
              <ActionButton
                label="Убрать"
                variant="remove"
                onClick={() => onRemove(container.id)}
              />
            }
          />
        </div>
      ))}
    </div>
  )
}
