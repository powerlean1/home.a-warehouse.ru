import zoneIcon from '@assets/icons/icon-zone.svg'
import type { Box, Shelf } from '@/entities/container'
import type { WarehouseType } from '@/entities/warehouse'
import type { Zone } from '@/entities/zone'
import { pluralizeRu } from '@/shared/lib/pluralize'
import { useNavigate } from 'react-router-dom'

interface WarehouseStructurePanelProps {
  warehouseId: string
  warehouseType: WarehouseType
  zones: Zone[]
  containersByZone: Record<string, (Shelf | Box)[]>
  totalZones: number
  totalContainers: number
  loading?: boolean
}

function containerCountLabel(count: number, warehouseType: WarehouseType): string {
  if (count === 0) {
    return warehouseType === 'shelves' ? 'Нет стеллажей' : 'Нет коробок'
  }

  return warehouseType === 'shelves'
    ? pluralizeRu(count, 'стеллаж', 'стеллажа', 'стеллажей')
    : pluralizeRu(count, 'коробка', 'коробки', 'коробок')
}

function structureSubtitle(
  totalZones: number,
  totalContainers: number,
  warehouseType: WarehouseType,
): string {
  const zonesPart = pluralizeRu(totalZones, 'зона', 'зоны', 'зон')
  const containersPart =
    warehouseType === 'shelves'
      ? pluralizeRu(totalContainers, 'стеллаж', 'стеллажа', 'стеллажей')
      : pluralizeRu(totalContainers, 'коробка', 'коробки', 'коробок')

  return `${zonesPart}, ${containersPart}`
}

function StructureSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {[0, 1].map((key) => (
        <div
          key={key}
          className="h-[62px] animate-pulse rounded-[25px] bg-surface-muted"
        />
      ))}
    </div>
  )
}

export function WarehouseStructurePanel({
  warehouseId,
  warehouseType,
  zones,
  containersByZone,
  totalZones,
  totalContainers,
  loading,
}: WarehouseStructurePanelProps) {
  const navigate = useNavigate()

  const headerSubtitle =
    totalZones > 0 || totalContainers > 0
      ? ` · ${structureSubtitle(totalZones, totalContainers, warehouseType)}`
      : ''

  return (
    <div>
      <h2 className="mb-4 px-3 text-page-heading font-medium text-text">
        Структура{headerSubtitle}
      </h2>

      {loading ? (
        <StructureSkeleton />
      ) : zones.length === 0 ? (
        <div className="flex h-[62px] items-center justify-between gap-3 rounded-[25px] border border-border-soft bg-surface-elevated px-4 shadow-[0_0_2px_rgba(0,0,0,0.05)]">
          <span className="text-lg font-medium text-accent-dark">Зоны не созданы</span>
          <button
            type="button"
            onClick={() => navigate(`/warehouses/${warehouseId}`)}
            className="shrink-0 text-sm font-medium text-text-link underline"
          >
            Настроить
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {zones.map((zone, index) => {
            const containers = containersByZone[zone.id] ?? []
            const hasContainers = containers.length > 0
            const rowClassName =
              'flex h-[62px] w-full items-center gap-3 rounded-[25px] border border-border-soft bg-surface-elevated px-4 shadow-[0_0_2px_rgba(0,0,0,0.05)] animate-fade-in'

            const content = (
              <>
                <img src={zoneIcon} alt="" className="h-[26px] w-[26px] shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-left text-lg font-medium text-accent-dark">
                  {zone.name}
                </span>
                <span className="shrink-0 text-sm font-medium text-text-muted">
                  {containerCountLabel(containers.length, warehouseType)}
                </span>
              </>
            )

            if (hasContainers) {
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => navigate(`/warehouses/${warehouseId}`)}
                  className={`${rowClassName} active:bg-surface-muted/50 transition-colors`}
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  {content}
                </button>
              )
            }

            return (
              <div
                key={zone.id}
                className={rowClassName}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {content}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
