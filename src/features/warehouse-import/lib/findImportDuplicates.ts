import type { Item } from '@/entities/item'
import { normalizeLookalikeName } from '@/shared/lib/resolvePrefixedNames'

import type { ImportDuplicateConflict, ImportDuplicateMatchType, ImportedItemDraft } from '../model/types'

function normalizeImportValue(value: string): string {
  return normalizeLookalikeName(value)
}

function matchesByName(importedName: string, existingName: string): boolean {
  return normalizeImportValue(importedName) === normalizeImportValue(existingName)
}

function matchesByArticle(importedArticle: string, existingArticle?: string): boolean {
  const article = importedArticle.trim()
  if (!article || !existingArticle?.trim()) return false
  return normalizeImportValue(article) === normalizeImportValue(existingArticle)
}

function resolveMatchType(
  importedItem: ImportedItemDraft,
  existingItem: Item,
): ImportDuplicateMatchType {
  const byName = matchesByName(importedItem.name, existingItem.name)
  const byArticle = matchesByArticle(importedItem.article, existingItem.article)

  if (byName && byArticle) return 'both'
  if (byArticle) return 'article'
  return 'name'
}

function isDuplicate(importedItem: ImportedItemDraft, existingItem: Item): boolean {
  return (
    matchesByName(importedItem.name, existingItem.name) ||
    matchesByArticle(importedItem.article, existingItem.article)
  )
}

export function findImportDuplicates(
  importedItems: ImportedItemDraft[],
  existingItems: Item[],
): ImportDuplicateConflict[] {
  const conflicts: ImportDuplicateConflict[] = []

  for (const importedItem of importedItems) {
    const existingItem = existingItems.find((item) => isDuplicate(importedItem, item))
    if (!existingItem) continue

    conflicts.push({
      importedItem,
      existingItem,
      matchedBy: resolveMatchType(importedItem, existingItem),
    })
  }

  return conflicts
}
