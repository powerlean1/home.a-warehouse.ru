import { useNavigate } from 'react-router-dom'
import boxIcon from '@assets/icons/icon-box-white.svg'
import warehouseHeroImage from '@assets/photos/warehouse-hero.png'
import type { Warehouse } from '@/entities/warehouse'

interface WarehouseHeroCardProps {
  warehouse: Warehouse | null
  itemCount: number
  loading?: boolean
  showName?: boolean
}

export function WarehouseHeroCard({
  warehouse,
  itemCount,
  loading,
  showName,
}: WarehouseHeroCardProps) {
  const navigate = useNavigate()

  if (loading) {
    return <div className="h-[200px] animate-pulse rounded-[25px] bg-surface-muted" />
  }

  if (!warehouse) {
    return <div className="h-[200px] animate-pulse rounded-[25px] bg-surface-muted" />
  }

  return (
    <button
      type="button"
      onClick={() => navigate(`/warehouses/${warehouse.id}`)}
      className="relative flex h-[200px] w-full overflow-hidden rounded-[25px] bg-accent-dark text-left shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.99] transition-transform animate-fade-in"
    >
      <div className="relative z-10 flex h-full flex-col justify-between p-[22px]">
        <div>
          {showName && (
            <p className="mb-2 truncate text-sm font-medium text-white/70">{warehouse.name}</p>
          )}
          <p className="text-[52px] font-medium leading-none text-white">{itemCount}</p>
        </div>
        <div>
          <p className="text-page-heading font-medium text-white">Товаров</p>
          <img src={boxIcon} alt="" className="mt-3 h-[38px] w-[38px]" aria-hidden />
        </div>
      </div>
      <img
        src={warehouseHeroImage}
        alt=""
        className="absolute right-0 top-[-26px] h-[252px] w-[241px] object-cover pointer-events-none"
        aria-hidden
      />
    </button>
  )
}
