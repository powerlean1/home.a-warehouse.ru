import type { WarehouseType } from '@/entities/warehouse'

interface WarehouseCreateProgressPanelProps {
  currentStep: number
  totalSteps: number
  placement?: {
    assigned: number
    total: number
    type: WarehouseType
  }
}

function placementLabel(assigned: number, total: number, type: WarehouseType): string {
  const containerWord = type === 'shelves' ? 'стеллажей' : 'коробок'
  return `Размещено ${assigned} из ${total} ${containerWord}`
}

function ProgressBar({
  value,
  max,
  className,
  label,
}: {
  value: number
  max: number
  className?: string
  label: string
}) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className={className}
    >
      <div className="h-full w-full overflow-hidden rounded-full bg-surface-muted">
        <div
          className="h-full rounded-full bg-accent-dark transition-[width] duration-200"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}

export function WarehouseCreateProgressPanel({
  currentStep,
  totalSteps,
  placement,
}: WarehouseCreateProgressPanelProps) {
  const wizardLabel = `Шаг ${currentStep} из ${totalSteps}`

  return (
    <div
      className="mt-6 flex h-[116px] flex-col justify-center gap-2 rounded-[30px] border border-border-soft bg-surface px-6 shadow-[0_0_2px_rgba(0,0,0,0.05)]"
      aria-label={wizardLabel}
    >
      <p className="text-sm font-medium text-text-muted">{wizardLabel}</p>

      <ProgressBar
        value={currentStep}
        max={totalSteps}
        className="h-2"
        label={wizardLabel}
      />

      {placement && (
        <>
          <p className="text-sm text-text-muted">
            {placementLabel(placement.assigned, placement.total, placement.type)}
          </p>
          <ProgressBar
            value={placement.assigned}
            max={placement.total}
            className="h-1.5"
            label={placementLabel(placement.assigned, placement.total, placement.type)}
          />
        </>
      )}
    </div>
  )
}
