import arrowLeftIcon from '@assets/icons/icon-arrow-left.svg'

import type { WarehouseType } from '@/entities/warehouse'

import { StepperInput } from '@/shared/ui/StepperInput'

import { WarehouseTypeToggle } from '@/shared/ui/WarehouseTypeToggle'

import { cn } from '@/shared/lib/cn'



interface WarehouseCreateStepOneProps {

  name: string

  warehouseType: WarehouseType

  zoneCount: number

  containerCount: number

  error: string

  onNameChange: (value: string) => void

  onWarehouseTypeChange: (value: WarehouseType) => void

  onZoneCountChange: (value: number) => void

  onContainerCountChange: (value: number) => void

  onBack: () => void

}



export function WarehouseCreateStepOne({

  name,

  warehouseType,

  zoneCount,

  containerCount,

  error,

  onNameChange,

  onWarehouseTypeChange,

  onZoneCountChange,

  onContainerCountChange,

  onBack,

}: WarehouseCreateStepOneProps) {

  const containerLabel = warehouseType === 'shelves' ? 'Количество стеллажей' : 'Количество коробок'



  return (

    <div className="flex flex-1 flex-col gap-6 animate-fade-in" data-node-id="6:5467">

      <button

        type="button"

        onClick={onBack}

        aria-label="Вернуться назад"

        className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[30px] border border-border-soft bg-surface-muted shadow-[0_0_2px_rgba(0,0,0,0.05)] active:scale-[0.98] transition-transform"

        data-node-id="148:321"

      >

        <img src={arrowLeftIcon} alt="" className="h-4 w-4" aria-hidden />

      </button>



      <h1

        className="px-1 text-page-title font-semibold text-accent-dark"

        data-node-id="6:5495"

      >

        Новый склад

      </h1>



      <WarehouseTypeToggle value={warehouseType} onChange={onWarehouseTypeChange} />

      <section>

        <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark" data-node-id="6:5540">

          Название склада

        </h2>

        <div

          className="relative flex h-[62px] w-full items-center rounded-[30px] border border-[#dadada] bg-surface px-8 shadow-[0_0_2px_rgba(0,0,0,0.05)]"

          data-node-id="6:5538"

        >

          <input

            type="text"

            placeholder="Например, Хранилище"

            value={name}

            onChange={(e) => onNameChange(e.target.value)}

            className={cn(

              'min-w-0 flex-1 bg-transparent text-[20px] font-medium text-accent-dark placeholder:text-[rgba(44,44,44,0.5)] outline-none',

              error && 'text-danger placeholder:text-danger/50',

            )}

          />

        </div>

        {error && <p className="mt-2 px-2 text-sm text-danger">{error}</p>}

      </section>



      <section>

        <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark" data-node-id="6:5545">

          Количество зон

        </h2>

        <StepperInput value={zoneCount} onChange={onZoneCountChange} />

      </section>



      <section>

        <h2 className="mb-3 px-2 text-page-heading font-medium text-accent-dark" data-node-id="6:5549">

          {containerLabel}

        </h2>

        <StepperInput value={containerCount} onChange={onContainerCountChange} />

      </section>



    </div>

  )

}


