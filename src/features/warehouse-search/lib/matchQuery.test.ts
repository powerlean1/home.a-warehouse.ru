import { describe, expect, it } from 'vitest'
import { matchesText, normalizeQuery } from './matchQuery'

describe('normalizeQuery', () => {
  it('trims and lowercases', () => {
    expect(normalizeQuery('  Стеллаж A  ')).toBe('стеллаж a')
  })
})

describe('matchesText', () => {
  it('matches substring case-insensitively', () => {
    expect(matchesText('Стеллаж 3', 'стеллаж')).toBe(true)
  })

  it('returns false for empty value', () => {
    expect(matchesText(undefined, 'test')).toBe(false)
  })
})
