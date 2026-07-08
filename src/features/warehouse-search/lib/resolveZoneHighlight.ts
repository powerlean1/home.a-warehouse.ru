import type { Box, Shelf } from '@/entities/container'
import type { Item } from '@/entities/item'
import type { Zone } from '@/entities/zone'
import { matchesText, normalizeQuery } from './matchQuery'

export interface ZoneHighlight {
  zoneHighlighted: boolean
  highlightedContainerId: string | null
}

export function resolveZoneHighlight(
  zone: Zone,
  containers: (Shelf | Box)[],
  itemsByParentId: Record<string, Item[]>,
  searchQuery: string,
): ZoneHighlight {
  const query = normalizeQuery(searchQuery)
  if (!query) {
    return { zoneHighlighted: false, highlightedContainerId: null }
  }

  const matchingContainer = containers.find((container) => {
    if (matchesText(container.name, query)) return true
    return (itemsByParentId[container.id] ?? []).some(
      (item) => matchesText(item.name, query) || matchesText(item.article, query),
    )
  })

  if (matchingContainer) {
    return { zoneHighlighted: false, highlightedContainerId: matchingContainer.id }
  }

  if (matchesText(zone.name, query)) {
    return { zoneHighlighted: true, highlightedContainerId: null }
  }

  return { zoneHighlighted: false, highlightedContainerId: null }
}
