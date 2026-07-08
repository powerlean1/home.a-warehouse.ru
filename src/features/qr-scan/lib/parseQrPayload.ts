export type QrNavigationTarget =
  | {
      type: 'container'
      warehouseId: string
      containerId: string
      cellId?: string
      itemId?: string
    }
  | {
      type: 'item'
      warehouseId: string
      itemId: string
    }

const CONTAINER_PATH = /^\/warehouses\/([^/]+)\/containers\/([^/?]+)/
const ITEM_PATH = /^\/items\/([^/]+)\/edit/

function splitPathAndQuery(raw: string): { pathname: string; searchParams: URLSearchParams } {
  const trimmed = raw.trim()

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    const url = new URL(trimmed)
    return { pathname: url.pathname, searchParams: url.searchParams }
  }

  const queryIndex = trimmed.indexOf('?')
  const pathPart = queryIndex >= 0 ? trimmed.slice(0, queryIndex) : trimmed
  const pathname = pathPart.startsWith('/') ? pathPart : `/${pathPart}`
  const searchParams = new URLSearchParams(queryIndex >= 0 ? trimmed.slice(queryIndex + 1) : '')

  return { pathname, searchParams }
}

export function parseQrPayload(raw: string): QrNavigationTarget | null {
  if (!raw.trim()) return null

  let pathname: string
  let searchParams: URLSearchParams

  try {
    ;({ pathname, searchParams } = splitPathAndQuery(raw))
  } catch {
    return null
  }

  const containerMatch = pathname.match(CONTAINER_PATH)
  if (containerMatch) {
    return {
      type: 'container',
      warehouseId: containerMatch[1],
      containerId: containerMatch[2],
      cellId: searchParams.get('cellId') ?? undefined,
      itemId: searchParams.get('itemId') ?? undefined,
    }
  }

  const itemMatch = pathname.match(ITEM_PATH)
  if (itemMatch) {
    return {
      type: 'item',
      itemId: itemMatch[1],
      warehouseId: searchParams.get('warehouseId') ?? '',
    }
  }

  return null
}
