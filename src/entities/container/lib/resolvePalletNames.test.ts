import { describe, expect, it } from 'vitest'
import { applyPalletPrefix, resolvePalletNames } from './resolvePalletNames'

describe('resolvePalletNames', () => {
  it('adds prefix when missing', () => {
    expect(resolvePalletNames('П-1', 1, [])).toEqual({
      ok: true,
      names: ['Паллета П-1'],
    })
  })

  it('does not duplicate prefix', () => {
    expect(applyPalletPrefix('Паллета П-1')).toBe('Паллета П-1')
  })

  it('rejects duplicate with lookalike letters', () => {
    expect(resolvePalletNames('C-1', 1, ['Паллета С-1'])).toEqual({
      ok: false,
      error: 'Такое название уже есть',
    })
  })

  it('creates numbered series skipping occupied slots', () => {
    expect(resolvePalletNames('П-1', 3, ['Паллета П-2'])).toEqual({
      ok: true,
      names: ['Паллета П-1', 'Паллета П-3', 'Паллета П-4'],
    })
  })
})
