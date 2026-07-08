import {
  applyEntityPrefix,
  resolvePrefixedNames,
  stripEntityPrefix,
  type ResolvePrefixedNamesResult,
} from '@/shared/lib/resolvePrefixedNames'

const PALLET_PREFIX = 'Паллета '

export function stripPalletPrefix(name: string): string {
  return stripEntityPrefix(name, PALLET_PREFIX)
}

export function applyPalletPrefix(core: string): string {
  return applyEntityPrefix(core, PALLET_PREFIX)
}

export type ResolvePalletNamesResult = ResolvePrefixedNamesResult

export function resolvePalletNames(
  input: string,
  count: number,
  existingNames: string[],
): ResolvePalletNamesResult {
  return resolvePrefixedNames({
    input,
    count,
    existingNames,
    prefix: PALLET_PREFIX,
    emptyError: 'Введите название паллеты',
    countError: 'Укажите количество паллет',
    duplicateError: 'Такое название уже есть',
    exhaustedError: 'Не удалось подобрать свободные названия',
  })
}
