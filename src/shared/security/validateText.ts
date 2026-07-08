import {
  MAX_ARTICLE_LENGTH,
  MAX_NAME_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_TAG_LENGTH,
  MAX_TAGS_COUNT,
} from '@/shared/security/constants'

export function clampText(value: string, maxLength: number): string {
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
