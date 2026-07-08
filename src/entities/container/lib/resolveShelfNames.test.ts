import { describe, expect, it } from 'vitest'
import { resolveShelfNames } from './resolveShelfNames'

describe('resolveShelfNames', () => {
  it('adds prefix when missing', () => {
    expect(resolveShelfNames('С-1', 1, [])).toEqual({
      ok: true,
      names: ['Стеллаж С-1'],
    })
  })

  it('rejects duplicate with lookalike letters', () => {
    expect(resolveShelfNames('C-1', 1, ['Стеллаж С-1'])).toEqual({
      ok: false,
      error: 'Такое название уже есть',
    })
  })

  it('creates numbered series skipping occupied slots', () => {
    expect(resolveShelfNames('С-1', 3, ['Стеллаж С-2'])).toEqual({
      ok: true,
      names: ['Стеллаж С-1', 'Стеллаж С-3', 'Стеллаж С-4'],
    })
  })
})
