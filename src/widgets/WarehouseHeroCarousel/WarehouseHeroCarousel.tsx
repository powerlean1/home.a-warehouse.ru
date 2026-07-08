import { useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Warehouse } from '@/entities/warehouse'
import { cn } from '@/shared/lib/cn'
import { WarehouseHeroCard } from '@/widgets/WarehouseHeroCard'

interface WarehouseHeroCarouselProps {
  warehouses: Warehouse[]
  activeWarehouseId: string | null
  itemCountsByWarehouseId: Record<string, number>
  loading?: boolean
  onSelect: (id: string) => void
}

export function WarehouseHeroCarousel({
  warehouses,
  activeWarehouseId,
  itemCountsByWarehouseId,
  loading,
  onSelect,
}: WarehouseHeroCarouselProps) {
  const navigate = useNavigate()
  const scrollRef = useRef<HTMLDivElement>(null)
  const scrollRafRef = useRef<number | null>(null)
  const initialScrollDoneRef = useRef(false)

  const scrollToWarehouse = useCallback((id: string, behavior: ScrollBehavior = 'smooth') => {
    const container = scrollRef.current
    if (!container) return

    const index = warehouses.findIndex((wh) => wh.id === id)
    if (index < 0) return

    container.scrollTo({
      left: index * container.clientWidth,
      behavior,
    })
  }, [warehouses])

  useEffect(() => {
    if (loading) {
      initialScrollDoneRef.current = false
      return
    }
    if (initialScrollDoneRef.current || !activeWarehouseId) return

    scrollToWarehouse(activeWarehouseId, 'instant')
    initialScrollDoneRef.current = true
  }, [loading, activeWarehouseId, scrollToWarehouse])

  const handleScroll = () => {
    if (scrollRafRef.current !== null) return

    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null

      const container = scrollRef.current
      if (!container || warehouses.length === 0) return

      const index = Math.round(container.scrollLeft / container.clientWidth)
      const warehouse = warehouses[index]
      if (warehouse && warehouse.id !== activeWarehouseId) {
        onSelect(warehouse.id)
      }
    })
  }

  if (loading) {
    return <div className="h-[200px] animate-pulse rounded-[25px] bg-surface-muted" />
  }

  if (warehouses.length === 0) {
    return (
      <button
        type="button"
        onClick={() => navigate('/warehouses/new')}
        className="flex h-[200px] w-full flex-col items-center justify-center rounded-[25px] bg-surface-muted px-6 text-center active:scale-[0.99] transition-transform animate-fade-in"
      >
        <p className="text-base font-medium text-text">Создайте первый склад</p>
        <p className="mt-1 text-sm text-text-muted">Выберите тип: стеллажи или коробки</p>
      </button>
    )
  }

  return (
    <div>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {warehouses.map((warehouse) => (
          <div key={warehouse.id} className="w-full shrink-0 snap-center snap-always">
            <WarehouseHeroCard
              warehouse={warehouse}
              itemCount={itemCountsByWarehouseId[warehouse.id] ?? 0}
              showName={warehouses.length > 1}
            />
          </div>
        ))}
      </div>

      {warehouses.length > 1 && (
        <div className="mt-4 flex justify-center gap-2">
          {warehouses.map((warehouse) => (
            <button
              key={warehouse.id}
              type="button"
              aria-label={warehouse.name}
              onClick={() => {
                onSelect(warehouse.id)
                scrollToWarehouse(warehouse.id)
              }}
              className={cn(
                'h-2 rounded-full transition-all',
                warehouse.id === activeWarehouseId
                  ? 'w-5 bg-primary'
                  : 'w-2 bg-border',
              )}
            />
          ))}
        </div>
      )}
    </div>
  )
}
