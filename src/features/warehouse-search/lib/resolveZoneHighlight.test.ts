import { describe, expect, it } from 'vitest'
import type { Shelf } from '@/entities/container'
import type { Item } from '@/entities/item'
import type { Zone } from '@/entities/zone'
import { resolveZoneHighlight } from './resolveZoneHighlight'

const zone: Zone = {
  id: 'z1',
  warehouseId: 'w1',
  name: 'Кухня',
  order: 0,
  updatedAt: '',
  syncStatus: 'local',
}

const shelf: Shelf = {
  id: 's1',
  zoneId: 'z1',
  name: 'Стеллаж 1',
  order: 0,
  updatedAt: '',
  syncStatus: 'local',
}

const item: Item = {
  id: 'i1',
  parentId: 's1',
  parentType: 'shelf',
  name: 'Кружка',
  article: 'ART-42',
  quantity: 1,
  updatedAt: '',
  syncStatus: 'local',
}

describe('resolveZoneHighlight', () => {
  it('returns no highlight for empty query', () => {
    expect(resolveZoneHighlight(zone, [shelf], { s1: [item] }, '')).toEqual({
      zoneHighlighted: false,
      highlightedContainerId: null,
    })
  })

  it('highlights zone when zone name matches', () => {
    expect(resolveZoneHighlight(zone, [shelf], { s1: [item] }, 'кухня')).toEqual({
      zoneHighlighted: true,
      highlightedContainerId: null,
    })
  })

  it('highlights container when shelf name matches', () => {
    expect(resolveZoneHighlight(zone, [shelf], { s1: [item] }, 'стеллаж 1')).toEqual({
      zoneHighlighted: false,
      highlightedContainerId: 's1',
    })
  })

  it('highlights container when item matches', () => {
    expect(resolveZoneHighlight(zone, [shelf], { s1: [item] }, 'art-42')).toEqual({
      zoneHighlighted: false,
      highlightedContainerId: 's1',
    })
  })
})
