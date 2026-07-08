import {
  applyEntityPrefix,
  resolvePrefixedNames,
  stripEntityPrefix,
  type ResolvePrefixedNamesResult,
} from '@/shared/lib/resolvePrefixedNames'

const SHELF_PREFIX = 'Стеллаж '

export function stripShelfPrefix(name: string): string {
  return stripEntityPrefix(name, SHELF_PREFIX)
}

export function applyShelfPrefix(core: string): string {
  return applyEntityPrefix(core, SHELF_PREFIX)
}

export type ResolveShelfNamesResult = ResolvePrefixedNamesResult

export function resolveShelfNames(
  input: string,
  count: number,
  existingNames: string[],
): ResolveShelfNamesResult {
  return resolvePrefixedNames({
    input,
    count,
    existingNames,
    prefix: SHELF_PREFIX,
    emptyError: 'Введите название стеллажа',
    countError: 'Укажите количество стеллажей',
    duplicateError: 'Такое название уже есть',
    exhaustedError: 'Не удалось подобрать свободные названия',
  })
}
