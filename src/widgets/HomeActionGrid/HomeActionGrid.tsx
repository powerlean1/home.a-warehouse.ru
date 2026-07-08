import type { ReactNode } from 'react'
import type { Warehouse } from '@/entities/warehouse'
import { cn } from '@/shared/lib/cn'
import { HomeStorageCarousel } from './HomeStorageCarousel'

interface HomeActionCardProps {
  title: string
  subtitle: string
  icon: string
  onClick?: () => void
  className?: string
  iconClassName?: string
  children?: ReactNode
}

function HomeActionCard({
  title,
  subtitle,
  icon,
  onClick,
  className,
  iconClassName = 'size-8',
}: HomeActionCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'action-card active:transition-transform animate-fade-in',
        className,
      )}
    >
      <img src={icon} alt="" className={cn('shrink-0', iconClassName)} aria-hidden />
      <div className="mt-auto min-w-0">
        <p className="truncate text-card-title font-semibold text-accent-dark">{title}</p>
        <p className="mt-[2px] text-card-subtitle font-medium text-text-legal">{subtitle}</p>
      </div>
    </button>
  )
}

interface HomeActionGridProps {
  warehouses: Warehouse[]
  activeWarehouseId: string | null
  itemCountsByWarehouseId: Record<string, number>
  onSelectWarehouse: (id: string) => void
  onStorage: () => void
  onImport: () => void
  onExport: () => void
  onSettings: () => void
  storageIcon: string
  importIcon: string
  exportIcon: string
  settingsIcon: string
}

export function HomeActionGrid({
  warehouses,
  activeWarehouseId,
  itemCountsByWarehouseId,
  onSelectWarehouse,
  onStorage,
  onImport,
  onExport,
  onSettings,
  storageIcon,
  importIcon,
  exportIcon,
  settingsIcon,
}: HomeActionGridProps) {
  return (
    <div className="grid min-w-0 grid-cols-2 gap-3">
      <HomeStorageCarousel
        warehouses={warehouses}
        activeWarehouseId={activeWarehouseId}
        itemCountsByWarehouseId={itemCountsByWarehouseId}
        storageIcon={storageIcon}
        onSelect={onSelectWarehouse}
        onStorage={onStorage}
      />
      <HomeActionCard
        title="Импорт"
        subtitle="xmls, pdf, csv"
        icon={importIcon}
        onClick={onImport}
      />
      <HomeActionCard
        title="Экспорт"
        subtitle="xmls, pdf, csv"
        icon={exportIcon}
        onClick={onExport}
      />
      <HomeActionCard
        title="Настройки"
        subtitle="Мой профиль"
        icon={settingsIcon}
        iconClassName="size-9"
        onClick={onSettings}
      />
    </div>
  )
}
