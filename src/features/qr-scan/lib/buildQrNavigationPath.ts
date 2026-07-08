import type { QrNavigationTarget } from './parseQrPayload'

export function buildQrNavigationPath(target: QrNavigationTarget): string {
  if (target.type === 'item') {
    const params = new URLSearchParams()
    if (target.warehouseId) params.set('warehouseId', target.warehouseId)
    const query = params.toString()
    return `/items/${target.itemId}/edit${query ? `?${query}` : ''}`
  }

  const params = new URLSearchParams()
  if (target.cellId) params.set('cellId', target.cellId)
  if (target.itemId) params.set('itemId', target.itemId)
  const query = params.toString()

  return `/warehouses/${target.warehouseId}/containers/${target.containerId}${query ? `?${query}` : ''}`
}
