import boxIcon from '@assets/icons/icon-box-stat.svg'
import warehouseIcon from '@assets/icons/icon-warehouse.svg'
import type { WarehouseStats } from '@/shared/api/repositories/types'

interface StatsGridProps {
  stats: WarehouseStats
  warehouseCount: number
}

const statItems = [
  { key: 'totalItems' as const, label: 'Товаров', icon: boxIcon },
  { key: 'warehouseCount' as const, label: 'Склад', icon: warehouseIcon },
]

export function StatsGrid({ stats, warehouseCount }: StatsGridProps) {
  const values = {
    totalItems: stats.totalItems,
    warehouseCount,
  }

  return (
    <div>
      <h2 className="mb-4 px-3 text-page-heading font-medium text-text">Статистика</h2>
      <div className="grid grid-cols-2 gap-4 min-[360px]:gap-[22px]">
        {statItems.map((item, index) => (
          <div
            key={item.key}
            className="relative flex h-[min(200px,42vw)] min-h-[160px] flex-col rounded-[25px] border border-border-soft bg-surface-elevated p-4 min-[360px]:p-[22px] shadow-[0_0_2px_rgba(0,0,0,0.05)] animate-fade-in"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <p className="text-stat-value font-medium leading-none text-primary">
              {values[item.key]}
            </p>
            <p className="mt-4 text-page-heading font-medium text-text">{item.label}</p>
            <img
              src={item.icon}
              alt=""
              className="mt-auto h-[38px] w-[38px] self-start"
              aria-hidden
            />
          </div>
        ))}
      </div>
    </div>
  )
}
