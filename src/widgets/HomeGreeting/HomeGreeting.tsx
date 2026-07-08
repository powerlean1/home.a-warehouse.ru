import { buildHomeGreeting, formatWarehouseCountLines } from './lib/greeting'

interface HomeGreetingProps {
  name: string
  warehouseCount: number
  loading?: boolean
}

export function HomeGreeting({ name, warehouseCount, loading }: HomeGreetingProps) {
  if (loading) {
    return (
      <div className="flex flex-col gap-4 animate-pulse">
        <div className="h-12 w-4/5 rounded-xl bg-surface-muted" />
        <div className="h-12 w-3/5 rounded-xl bg-surface-muted" />
      </div>
    )
  }

  const warehouseLines = formatWarehouseCountLines(warehouseCount)

  return (
    <div className="animate-fade-in min-w-0" data-node-id="227:22">
      <h1 className="text-greeting font-semibold text-[#428cc0]">
        {buildHomeGreeting(name)}
      </h1>
      <p
        className="mt-[2px] text-greeting font-semibold leading-tight text-accent-dark"
        data-node-id="227:23"
      >
        <span className="block">{warehouseLines.prefix}</span>
        <span className="block">{warehouseLines.suffix}</span>
      </p>
    </div>
  )
}
