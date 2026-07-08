export function normalizeQuery(query: string): string {
  return query.trim().toLowerCase()
}

export function matchesText(value: string | undefined, query: string): boolean {
  if (!value) return false
  return value.toLowerCase().includes(query)
}
