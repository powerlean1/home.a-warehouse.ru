import {
  applyEntityPrefix,
  resolvePrefixedNames,
  stripEntityPrefix,
  type ResolvePrefixedNamesResult,
} from '@/shared/lib/resolvePrefixedNames'

const BOX_PREFIX = 'Коробка '

export function stripBoxPrefix(name: string): string {
  return stripEntityPrefix(name, BOX_PREFIX)
}

export function applyBoxPrefix(core: string): string {
  return applyEntityPrefix(core, BOX_PREFIX)
}

export type ResolveBoxNamesResult = ResolvePrefixedNamesResult

export function resolveBoxNames(
  input: string,
  count: number,
  existingNames: string[],
): ResolveBoxNamesResult {
  return resolvePrefixedNames({
    input,
    count,
    existingNames,
    prefix: BOX_PREFIX,
    emptyError: 'Введите название коробки',
    countError: 'Укажите количество коробок',
    duplicateError: 'Такое название уже есть',
    exhaustedError: 'Не удалось подобрать свободные названия',
  })
}
