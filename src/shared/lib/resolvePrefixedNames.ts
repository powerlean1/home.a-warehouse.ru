const LOOKALIKE_TO_LATIN: Record<string, string> = {
  a: 'a',
  а: 'a',
  o: 'o',
  о: 'o',
  c: 'c',
  с: 'c',
  e: 'e',
  е: 'e',
  t: 't',
  т: 't',
  p: 'p',
  р: 'p',
  h: 'h',
  н: 'h',
  k: 'k',
  к: 'k',
  x: 'x',
  х: 'x',
  b: 'b',
  в: 'b',
  m: 'm',
  м: 'm',
}

export function normalizeLookalikeName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .split('')
    .map((char) => LOOKALIKE_TO_LATIN[char] ?? char)
    .join('')
}

export function stripEntityPrefix(name: string, prefix: string): string {
  const trimmed = name.trim()
  const pattern = new RegExp(`^${prefix.trim()}\\s+`, 'i')
  if (pattern.test(trimmed)) {
    return trimmed.replace(pattern, '').trim()
  }
  return trimmed
}

export function applyEntityPrefix(core: string, prefix: string): string {
  return `${prefix}${stripEntityPrefix(core, prefix)}`
}

function parseNumberedCore(core: string): { stem: string; startNum: number } | null {
  const match = core.match(/^(.*?)(\d+)$/)
  if (!match) return null
  return { stem: match[1], startNum: Number.parseInt(match[2], 10) }
}

export type ResolvePrefixedNamesResult =
  | { ok: true; names: string[] }
  | { ok: false; error: string }

interface ResolvePrefixedNamesOptions {
  input: string
  count: number
  existingNames: string[]
  prefix: string
  emptyError: string
  countError: string
  duplicateError: string
  exhaustedError: string
}

export function resolvePrefixedNames({
  input,
  count,
  existingNames,
  prefix,
  emptyError,
  countError,
  duplicateError,
  exhaustedError,
}: ResolvePrefixedNamesOptions): ResolvePrefixedNamesResult {
  const core = stripEntityPrefix(input, prefix)
  if (!core) {
    return { ok: false, error: emptyError }
  }

  if (count < 1) {
    return { ok: false, error: countError }
  }

  const occupied = new Set(existingNames.map(normalizeLookalikeName))
  const batch = new Set<string>()

  const isTaken = (name: string) => {
    const key = normalizeLookalikeName(name)
    return occupied.has(key) || batch.has(key)
  }

  const reserve = (name: string) => {
    batch.add(normalizeLookalikeName(name))
    return name
  }

  if (count === 1) {
    const finalName = applyEntityPrefix(core, prefix)
    if (isTaken(finalName)) {
      return { ok: false, error: duplicateError }
    }
    return { ok: true, names: [finalName] }
  }

  const parsed = parseNumberedCore(core)
  const stem = parsed?.stem ?? core
  const startNum = parsed?.startNum ?? 1

  const names: string[] = []
  let num = startNum
  const maxAttempts = Math.max(1000, startNum + count + existingNames.length + 10)

  while (names.length < count && num <= maxAttempts) {
    const candidate = `${prefix}${stem}${num}`
    if (!isTaken(candidate)) {
      names.push(reserve(candidate))
    }
    num += 1
  }

  if (names.length < count) {
    return { ok: false, error: exhaustedError }
  }

  return { ok: true, names }
}
