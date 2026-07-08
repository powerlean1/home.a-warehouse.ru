import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'
import { WarehouseSetupZoneCard } from '@/widgets/WarehouseSetupZoneCard'
import {
  containerLabel,
  isPalletContainerName,
  type SetupZone,
} from '@/pages/WarehouseCreatePage/types'
import type { WarehouseType } from '@/entities/warehouse'

interface WarehouseCreateStepTwoProps {
  name: string
  type: WarehouseType
  containerCount: number
  palletCount: number
  zones: SetupZone[]
  error: string
  editOpen: boolean
  onBack: () => void
  onPlaceContainer: (zoneId: string) => void
  onZonesChange: (zones: SetupZone[]) => void
}

function placementStatsLabel(assigned: number, total: number, type: WarehouseType): string {
  const word = type === 'shelves' ? 'стеллажей' : 'коробок'
  return `Расставлено ${assigned} из ${total} ${word}`
}

function palletStatsLabel(assigned: number, total: number): string {
  const word = total === 1 ? 'паллета' : total < 5 ? 'паллеты' : 'паллет'
  return `Расставлено ${assigned} из ${total} ${word}`
}

export function WarehouseCreateStepTwo({
  name,
  type,
  containerCount,
  palletCount,
  zones,
  error,
  editOpen,
  onBack,
  onPlaceContainer,
  onZonesChange,
}: WarehouseCreateStepTwoProps) {
  const assignedShelfCount =
    type === 'shelves'
      ? zones.reduce(
          (sum, zone) =>
            sum +
            zone.containers.filter((container) => !isPalletContainerName(container.name)).length,
          0,
        )
      : zones.reduce((sum, zone) => sum + zone.containers.length, 0)
  const assignedPalletCount =
    type === 'shelves'
      ? zones.reduce(
          (sum, zone) =>
            sum + zone.containers.filter((container) => isPalletContainerName(container.name)).length,
          0,
        )
      : 0
  const canAddMore =
    type === 'shelves'
      ? assignedShelfCount < containerCount || assignedPalletCount < palletCount
      : assignedShelfCount < containerCount
  const sectionTitle = type === 'shelves' ? 'Расстановка стеллажей' : 'Расстановка коробок'
  const palletTotal = type === 'shelves' ? palletCount : 0

  const handleAdd = (zoneId: string) => {
    if (!canAddMore) return
    onPlaceContainer(zoneId)
  }

  const handleRemove = (zoneId: string, containerId: string) => {
    const nextZones = zones.map((zone) =>
      zone.id === zoneId
        ? {
            ...zone,
            containers: zone.containers.filter((container) => container.id !== containerId),
          }
        : zone,
    )

    let shelfIndex = 1
    let palletIndex = 1
    onZonesChange(
      nextZones.map((zone) => ({
        ...zone,
        containers: zone.containers.map((container) => ({
          ...container,
          name: isPalletContainerName(container.name)
            ? `Паллета П-${palletIndex++}`
            : containerLabel(type, shelfIndex++),
        })),
      })),
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col animate-fade-in" data-node-id="148:396">
      <div className="flex flex-col gap-6">
        <button
          type="button"
          onClick={onBack}
          aria-label="Вернуться назад"
          className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
          data-node-id="148:468"
        >
          <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />
        </button>

        <h1
          className="px-1 text-page-title font-semibold text-accent-dark"
          data-node-id="148:473"
        >
          {name}
        </h1>
      </div>

      <section className="mt-10 flex min-h-0 flex-1 flex-col">
        <h2
          className="mb-[22px] px-2 text-page-heading font-medium text-accent-dark"
          data-node-id="148:425"
        >
          {sectionTitle}
        </h2>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-col gap-[22px] pb-4">
            {zones.map((zone) => (
              <WarehouseSetupZoneCard
                key={zone.id}
                name={zone.name}
                containers={zone.containers}
                containerType={type}
                canAdd={canAddMore}
                editMode={editOpen}
                onAdd={() => handleAdd(zone.id)}
                onRemove={(containerId) => handleRemove(zone.id, containerId)}
              />
            ))}
          </div>

          {error && <p className="px-2 text-sm text-danger">{error}</p>}
        </div>
      </section>

      <footer className="mt-6 shrink-0 px-2 pb-2">
        <div className="flex flex-col gap-2">
          <p className="text-card-title font-medium text-accent-dark" data-node-id="148:702">
            {placementStatsLabel(assignedShelfCount, containerCount, type)}
          </p>
          {palletTotal > 0 && (
            <p className="text-card-title font-medium text-accent-dark" data-node-id="148:703">
              {palletStatsLabel(assignedPalletCount, palletTotal)}
            </p>
          )}
        </div>
      </footer>
    </div>
  )
}
