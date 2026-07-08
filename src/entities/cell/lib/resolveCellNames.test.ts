import { describe, expect, it } from 'vitest'
import { applyCellPrefix, resolveCellNames, stripCellPrefix } from './resolveCellNames'

describe('stripCellPrefix', () => {
  it('removes duplicate prefix', () => {
    expect(stripCellPrefix('Ячейка А-1')).toBe('А-1')
    expect(stripCellPrefix('ячейка А-1')).toBe('А-1')
  })
})

describe('applyCellPrefix', () => {
  it('adds prefix when missing', () => {
    expect(applyCellPrefix('А-1')).toBe('Ячейка А-1')
  })

  it('does not duplicate prefix', () => {
    expect(applyCellPrefix('Ячейка А-1')).toBe('Ячейка А-1')
  })
})

describe('resolveCellNames', () => {
  it('creates single prefixed name', () => {
    expect(resolveCellNames('А-1', 1, [])).toEqual({
      ok: true,
      names: ['Ячейка А-1'],
    })
  })

  it('rejects duplicate single name', () => {
    expect(resolveCellNames('А-1', 1, ['Ячейка А-1'])).toEqual({
      ok: false,
      error: 'Такое название уже есть',
    })
  })

  it('treats latin and cyrillic lookalikes as same name', () => {
    expect(resolveCellNames('A-1', 1, ['Ячейка А-1'])).toEqual({
      ok: false,
      error: 'Такое название уже есть',
    })
    expect(resolveCellNames('Ячейка O-7', 1, ['Ячейка О-7'])).toEqual({
      ok: false,
      error: 'Такое название уже есть',
    })
  })

  it('creates numbered series', () => {
    expect(resolveCellNames('А-1', 3, [])).toEqual({
      ok: true,
      names: ['Ячейка А-1', 'Ячейка А-2', 'Ячейка А-3'],
    })
  })

  it('skips occupied numbers in series', () => {
    expect(resolveCellNames('А-1', 3, ['Ячейка А-2', 'Ячейка А-3'])).toEqual({
      ok: true,
      names: ['Ячейка А-1', 'Ячейка А-4', 'Ячейка А-5'],
    })
  })

  it('skips occupied numbers with mixed alphabets', () => {
    expect(resolveCellNames('A-1', 3, ['Ячейка А-2', 'Ячейка A-3'])).toEqual({
      ok: true,
      names: ['Ячейка A-1', 'Ячейка A-4', 'Ячейка A-5'],
    })
  })
})
