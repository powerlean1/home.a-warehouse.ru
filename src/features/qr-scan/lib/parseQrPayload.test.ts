import { describe, expect, it } from 'vitest'
import { parseQrPayload } from './parseQrPayload'

describe('parseQrPayload', () => {
  it('parses container URL with origin', () => {
    expect(
      parseQrPayload('https://askald.local/warehouses/wh-1/containers/shelf-2'),
    ).toEqual({
      type: 'container',
      warehouseId: 'wh-1',
      containerId: 'shelf-2',
      cellId: undefined,
      itemId: undefined,
    })
  })

  it('parses relative container URL with cell and item params', () => {
    expect(
      parseQrPayload('/warehouses/wh-1/containers/box-3?cellId=cell-4&itemId=item-5'),
    ).toEqual({
      type: 'container',
      warehouseId: 'wh-1',
      containerId: 'box-3',
      cellId: 'cell-4',
      itemId: 'item-5',
    })
  })

  it('parses item edit URL', () => {
    expect(parseQrPayload('/items/item-7/edit?warehouseId=wh-1')).toEqual({
      type: 'item',
      itemId: 'item-7',
      warehouseId: 'wh-1',
    })
  })

  it('returns null for unknown payload', () => {
    expect(parseQrPayload('hello-world')).toBeNull()
  })
})
