import type { Item } from '@/entities/item'

export interface ImportedItemDraft {
  id: string
  name: string
  article: string
  photo: string
  parameters: [string, string, string]
  quantity: number
}

export type ImportDuplicateMatchType = 'name' | 'article' | 'both'

export interface ImportDuplicateConflict {
  importedItem: ImportedItemDraft
  existingItem: Item
  matchedBy: ImportDuplicateMatchType
}
