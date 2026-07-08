export interface CreatedContainerInfo {
  id: string
  name: string
  zoneName: string
  qrCode?: string
}

export function buildCreatedContainerInfo(
  warehouseId: string,
  container: { id: string; name: string; qrCode?: string },
  zoneName: string,
): CreatedContainerInfo {
  return {
    id: container.id,
    name: container.name,
    zoneName,
    qrCode: container.qrCode ?? buildContainerQrPath(warehouseId, container.id),
  }
}

export function buildContainerQrPath(warehouseId: string, containerId: string): string {
  return `/warehouses/${warehouseId}/containers/${containerId}`
}

export function buildCellQrPath(warehouseId: string, shelfId: string, cellId: string): string {
  return `${buildContainerQrPath(warehouseId, shelfId)}?cellId=${cellId}`
}

export interface CreatedCellInfo {
  id: string
  name: string
  shelfId: string
  shelfName: string
  qrCode: string
}

export function buildContainerQrUrl(warehouseId: string, containerId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return `${origin}${buildContainerQrPath(warehouseId, containerId)}`
}

export function resolveContainerQrUrl(qrCode: string): string {
  if (qrCode.startsWith('http://') || qrCode.startsWith('https://')) {
    return qrCode
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return `${origin}${qrCode.startsWith('/') ? qrCode : `/${qrCode}`}`
}
