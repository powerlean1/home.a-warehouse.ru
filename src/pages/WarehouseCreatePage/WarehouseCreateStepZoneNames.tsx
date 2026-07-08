import warehouseIcon from '@assets/icons/icon-warehouse.svg'
import { cn } from '@/shared/lib/cn'
import type { SetupZone } from '@/pages/WarehouseCreatePage/types'
import { WarehouseCreateProgressPanel } from '@/pages/WarehouseCreatePage/WarehouseCreateProgressPanel'

interface WarehouseCreateStepZoneNamesProps {
  name: string
  zones: SetupZone[]
  totalSteps: number
  error: string
  loading: boolean
  onBack: () => void
  onContinue: () => void
  onZonesChange: (zones: SetupZone[]) => void
}

export function WarehouseCreateStepZoneNames({
  name,
  zones,
  totalSteps,
  error,
  loading,
  onBack,
  onContinue,
  onZonesChange,
}: WarehouseCreateStepZoneNamesProps) {
  const handleNameChange = (zoneId: string, value: string) => {
    onZonesChange(
      zones.map((zone) => (zone.id === zoneId ? { ...zone, name: value } : zone)),
    )
  }

  return (
    <>
      <h1 className="px-3 text-page-heading font-medium text-accent-dark animate-fade-in">
        Склад <span className="font-semibold">{name}</span>
      </h1>

      <button
        type="button"
        onClick={onBack}
        className="mt-4 self-start rounded-[30px] border border-border-soft bg-surface-muted px-5 py-3.5 text-lg font-medium text-accent-dark shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"
      >
        Вернуться назад
      </button>

      <WarehouseCreateProgressPanel currentStep={2} totalSteps={totalSteps} />

      <section className="mt-8 flex flex-1 flex-col">
        <h2 className="mb-4 px-3 text-page-heading font-medium text-accent-dark">
          Измените название зон
        </h2>

        <div className="flex flex-col gap-3">
          {zones.map((zone) => (
            <div
              key={zone.id}
              className="flex h-[62px] items-center gap-4 rounded-[25px] border border-border-soft bg-surface px-5 shadow-[0_0_2px_rgba(0,0,0,0.05)]"
            >
              <img src={warehouseIcon} alt="" className="h-[26px] w-[26px] shrink-0" aria-hidden />
              <input
                type="text"
                value={zone.name}
                onChange={(e) => handleNameChange(zone.id, e.target.value)}
                aria-label={`Название ${zone.name}`}
                className={cn(
                  'min-w-0 flex-1 bg-transparent text-lg font-medium text-accent-dark outline-none',
                  error && !zone.name.trim() && 'text-danger',
                )}
              />
            </div>
          ))}
        </div>

        {error && <p className="mt-4 px-3 text-sm text-danger">{error}</p>}
      </section>

      <button
        type="button"
        onClick={onContinue}
        disabled={loading}
        className="btn-primary mt-10 w-full rounded-[30px] bg-accent-dark font-medium text-white transition-transform active:scale-[0.98] disabled:opacity-50"
      >
        {loading ? 'Создание…' : 'Продолжить'}
      </button>
    </>
  )
}
