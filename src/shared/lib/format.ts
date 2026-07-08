export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso))
}

export function formatQuantity(quantity: number, unit?: string): string {
  return unit ? `${quantity} ${unit}` : String(quantity)
}
