export function formatStorageType(type: 'shelf' | 'box', name: string): string {
  if (!name) return ''
  const prefix = type === 'shelf' ? 'Стеллаж' : 'Коробка'
  return name.startsWith(prefix) ? name : `${prefix} ${name}`
}
