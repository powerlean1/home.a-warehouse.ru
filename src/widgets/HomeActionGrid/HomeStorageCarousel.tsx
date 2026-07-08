import { useCallback, useEffect, useRef } from 'react'
import type { Warehouse } from '@/entities/warehouse'
import { cn } from '@/shared/lib/cn'

function formatItemCount(count: number): string {
  const mod10 = count % 10
  const mod100 = count % 100

  if (mod10 === 1 && mod100 !== 11) return `${count} товар`
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${count} товара`
  return `${count} товаров`
}

interface HomeStorageCarouselProps {
  warehouses: Warehouse[]
  activeWarehouseId: string | null
  itemCountsByWarehouseId: Record<string, number>
  storageIcon: string
  onSelect: (id: string) => void
  onStorage: () => void
}

export function HomeStorageCarousel({
  warehouses,
  activeWarehouseId,
  itemCountsByWarehouseId,
  storageIcon,
  onSelect,
  onStorage,
}: HomeStorageCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const scrollRafRef = useRef<number | null>(null)
  const initialScrollDoneRef = useRef(false)

  const scrollToWarehouse = useCallback(
    (id: string, behavior: ScrollBehavior = 'smooth') => {
      const container = scrollRef.current
      if (!container) return

      const index = warehouses.findIndex((warehouse) => warehouse.id === id)
      if (index < 0) return

      container.scrollTo({
        left: index * container.clientWidth,
        behavior,
      })
    },
    [warehouses],
  )

  useEffect(() => {
    if (warehouses.length <= 1) {
      initialScrollDoneRef.current = false
      return
    }
    if (initialScrollDoneRef.current || !activeWarehouseId) return

    scrollToWarehouse(activeWarehouseId, 'instant')
    initialScrollDoneRef.current = true
  }, [warehouses.length, activeWarehouseId, scrollToWarehouse])

  const handleScroll = () => {
    if (scrollRafRef.current !== null) return

    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null

      const container = scrollRef.current
      if (!container || warehouses.length <= 1) return

      const index = Math.round(container.scrollLeft / container.clientWidth)
      const warehouse = warehouses[index]
      if (warehouse && warehouse.id !== activeWarehouseId) {
        onSelect(warehouse.id)
      }
    })
  }

  if (warehouses.length === 0) {
    return (
      <button
        type="button"
        onClick={onStorage}
        className="action-card w-full animate-fade-in active:transition-transform"
      >
        <img src={storageIcon} alt="" className="size-8 shrink-0" aria-hidden />
        <div className="mt-auto min-w-0">
          <p className="truncate text-card-title font-semibold text-accent-dark">Хранилище</p>
          <p className="mt-[2px] text-card-subtitle font-medium text-text-legal">
            Создать склад
          </p>
        </div>
      </button>
    )
  }

  if (warehouses.length === 1) {
    const warehouse = warehouses[0]

    return (
      <button
        type="button"
        onClick={onStorage}
        className="action-card w-full animate-fade-in active:transition-transform"
      >
        <img src={storageIcon} alt="" className="size-8 shrink-0" aria-hidden />
        <div className="mt-auto min-w-0">
          <p className="truncate text-card-title font-semibold text-accent-dark">
            {warehouse.name}
          </p>
          <p className="mt-[2px] text-card-subtitle font-medium text-text-legal">
            {formatItemCount(itemCountsByWarehouseId[warehouse.id] ?? 0)}
          </p>
        </div>
      </button>
    )
  }

  return (
    <div
      className="action-card-shell pb-[18px] animate-fade-in"
    >
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {warehouses.map((warehouse) => (
          <button
            key={warehouse.id}
            type="button"
            onClick={onStorage}
            className="flex h-full w-full min-w-0 shrink-0 snap-center snap-always flex-col p-card text-left"
          >
            <img src={storageIcon} alt="" className="size-8 shrink-0" aria-hidden />
            <div className="mt-auto min-w-0 pb-[6px]">
              <p className="truncate text-card-title font-semibold text-accent-dark">
                {warehouse.name}
              </p>
              <p className="mt-[2px] text-card-subtitle font-medium text-text-legal">
                {formatItemCount(itemCountsByWarehouseId[warehouse.id] ?? 0)}
              </p>
            </div>
          </button>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-[14px] flex justify-center gap-[6px]">
        {warehouses.map((warehouse) => (
          <button
            key={warehouse.id}
            type="button"
            aria-label={warehouse.name}
            aria-current={warehouse.id === activeWarehouseId ? 'true' : undefined}
            onClick={() => {
              onSelect(warehouse.id)
              scrollToWarehouse(warehouse.id)
            }}
            className={cn(
              'pointer-events-auto h-[6px] rounded-full transition-all',
              warehouse.id === activeWarehouseId
                ? 'w-[18px] bg-accent-dark'
                : 'w-[6px] bg-[#dadada]',
            )}
          />
        ))}
      </div>
    </div>
  )
}
