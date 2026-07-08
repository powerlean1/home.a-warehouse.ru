import type { Item } from '@/entities/item'

import { findImportDuplicates } from './findImportDuplicates'
import type { ImportedItemDraft } from '../model/types'

export function isImportItemDuplicate(
  importedItem: ImportedItemDraft,
  existingItems: Item[],
  excludeItemId?: string,
): boolean {
  const candidates = excludeItemId
    ? existingItems.filter((item) => item.id !== excludeItemId)
    : existingItems

  return findImportDuplicates([importedItem], candidates).length > 0
}
