import { describe, expect, it } from 'vitest'

import type { Item } from '@/entities/item'

import { findImportDuplicates } from './findImportDuplicates'
import type { ImportedItemDraft } from '../model/types'

function makeImportedItem(overrides: Partial<ImportedItemDraft> = {}): ImportedItemDraft {
  return {
    id: 'import-1',
    name: 'Куртка зимняя серая',
    article: '256787893',
    photo: '',
    parameters: ['', '', ''],
    quantity: 1,
    ...overrides,
  }
}

function makeExistingItem(overrides: Partial<Item> = {}): Item {
  return {
    id: 'existing-1',
    parentId: 'shelf-1',
    parentType: 'shelf',
    name: 'Куртка зимняя серая',
    article: '256787893',
    quantity: 2,
    updatedAt: '2026-01-01T00:00:00.000Z',
    syncStatus: 'local',
    ...overrides,
  }
}

describe('findImportDuplicates', () => {
  it('detects duplicate by name', () => {
    const conflicts = findImportDuplicates(
      [makeImportedItem({ article: '' })],
      [makeExistingItem({ article: 'other' })],
    )

    expect(conflicts).toHaveLength(1)
    expect(conflicts[0]?.matchedBy).toBe('name')
  })

  it('detects duplicate by article', () => {
    const conflicts = findImportDuplicates(
      [makeImportedItem({ name: 'Новое название' })],
      [makeExistingItem({ name: 'Другое название' })],
    )

    expect(conflicts).toHaveLength(1)
    expect(conflicts[0]?.matchedBy).toBe('article')
  })

  it('detects duplicate by both name and article', () => {
    const conflicts = findImportDuplicates([makeImportedItem()], [makeExistingItem()])

    expect(conflicts).toHaveLength(1)
    expect(conflicts[0]?.matchedBy).toBe('both')
  })

  it('treats lookalike letters as equal', () => {
    const conflicts = findImportDuplicates(
      [makeImportedItem({ name: 'Куртка A-1' })],
      [makeExistingItem({ name: 'Куртка А-1' })],
    )

    expect(conflicts).toHaveLength(1)
  })

  it('returns empty list when there are no duplicates', () => {
    const conflicts = findImportDuplicates(
      [makeImportedItem({ name: 'Уникальный товар', article: '111' })],
      [makeExistingItem({ name: 'Другой товар', article: '222' })],
    )

    expect(conflicts).toEqual([])
  })
})
