import minusIcon from '@assets/icons/icon-stepper-minus.svg'
import plusIcon from '@assets/icons/icon-stepper-plus.svg'
import { cn } from '@/shared/lib/cn'

interface StepperInputProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  className?: string
}

export function StepperInput({
  value,
  onChange,
  min = 0,
  max = 99,
  className,
}: StepperInputProps) {
  const decrement = () => onChange(Math.max(min, value - 1))
  const increment = () => onChange(Math.min(max, value + 1))

  return (
    <div
      className={cn(
        'relative flex h-[62px] w-full items-center rounded-[30px] border border-[#dadada] bg-surface shadow-[0_0_2px_rgba(0,0,0,0.05)]',
        className,
      )}
    >
      <button
        type="button"
        onClick={decrement}
        disabled={value <= min}
        aria-label="Уменьшить"
        className="flex h-full w-[72px] shrink-0 items-center justify-center disabled:opacity-30 active:scale-95 transition-transform"
      >
        <img src={minusIcon} alt="" className="h-5 w-5" aria-hidden />
      </button>

      <span className="flex-1 text-center text-[20px] font-medium text-[rgba(44,44,44,0.5)]">
        {value}
      </span>

      <button
        type="button"
        onClick={increment}
        disabled={value >= max}
        aria-label="Увеличить"
        className="flex h-full w-[72px] shrink-0 items-center justify-center disabled:opacity-30 active:scale-95 transition-transform"
      >
        <img src={plusIcon} alt="" className="h-5 w-5" aria-hidden />
      </button>
    </div>
  )
}
