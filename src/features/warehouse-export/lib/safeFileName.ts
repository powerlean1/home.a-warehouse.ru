export function safeFileName(value: string): string {
  return value.replace(/[^\w\u0400-\u04FF-]+/g, '_').slice(0, 40) || 'export'
}
