import type { WarehouseType } from '@/entities/warehouse'
import { cn } from '@/shared/lib/cn'

interface WarehouseTypeToggleProps {
  value: WarehouseType
  onChange: (value: WarehouseType) => void
}

export function WarehouseTypeToggle({ value, onChange }: WarehouseTypeToggleProps) {
  return (
    <div
      className="flex h-[53px] w-full rounded-[15px] border border-[#ebebeb] bg-surface-muted p-[3px] shadow-[0_0_2px_rgba(0,0,0,0.05)]"
      data-node-id="148:345"
      role="tablist"
      aria-label="Тип склада"
    >
      {(['shelves', 'boxes'] as const).map((type) => (
        <button
          key={type}
          type="button"
          role="tab"
          aria-selected={value === type}
          onClick={() => onChange(type)}
          className={cn(
            'flex flex-1 items-center justify-center rounded-[15px] text-page-heading font-medium text-accent-dark transition-colors active:opacity-70',
            value === type && 'bg-white shadow-[0_0_2px_rgba(0,0,0,0.03)]',
          )}
        >
          {type === 'shelves' ? 'Стеллажи' : 'Коробки'}
        </button>
      ))}
    </div>
  )
}
