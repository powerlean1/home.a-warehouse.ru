import type { ImportDuplicateConflict, ImportedItemDraft } from '../model/types'

const SESSION_KEY = 'askald-import-duplicates'

export interface ImportDuplicateSession {
  warehouseId: string
  items: ImportedItemDraft[]
  conflicts: ImportDuplicateConflict[]
  currentIndex: number
  resolvedImportedIds: string[]
}

export function saveImportDuplicateSession(session: ImportDuplicateSession): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function loadImportDuplicateSession(): ImportDuplicateSession | null {
  const raw = sessionStorage.getItem(SESSION_KEY)
  if (!raw) return null

  try {
    return JSON.parse(raw) as ImportDuplicateSession
  } catch {
    return null
  }
}

export function clearImportDuplicateSession(): void {
  sessionStorage.removeItem(SESSION_KEY)
}
