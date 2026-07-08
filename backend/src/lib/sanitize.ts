const MAX_NAME_LENGTH = 200
const MAX_ARTICLE_LENGTH = 100
const MAX_NOTES_LENGTH = 2000
const MAX_TAG_LENGTH = 50
const MAX_TAGS_COUNT = 20

function clampText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength)
}

export function sanitizeName(value: string): string {
  return clampText(value, MAX_NAME_LENGTH)
}

export function sanitizeArticle(value: string | undefined): string | undefined {
  if (!value) return undefined
  const trimmed = clampText(value, MAX_ARTICLE_LENGTH)
  return trimmed || undefined
}

export function sanitizeNotes(value: string | undefined): string | undefined {
  if (!value) return undefined
  const trimmed = clampText(value, MAX_NOTES_LENGTH)
  return trimmed || undefined
}

export function sanitizeTags(tags: string[] | undefined): string[] | undefined {
  if (!tags?.length) return undefined

  const unique = [
    ...new Set(tags.map((tag) => clampText(tag, MAX_TAG_LENGTH)).filter(Boolean)),
  ].slice(0, MAX_TAGS_COUNT)

  return unique.length ? unique : undefined
}

export function buildContainerQrPath(warehouseId: string, containerId: string): string {
  return `/warehouses/${warehouseId}/containers/${containerId}`
}
