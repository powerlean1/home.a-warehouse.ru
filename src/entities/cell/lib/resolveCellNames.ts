import {
  applyEntityPrefix,
  normalizeLookalikeName,
  resolvePrefixedNames,
  stripEntityPrefix,
  type ResolvePrefixedNamesResult,
} from '@/shared/lib/resolvePrefixedNames'

const CELL_PREFIX = 'Ячейка '

export function stripCellPrefix(name: string): string {
  return stripEntityPrefix(name, CELL_PREFIX)
}

export function applyCellPrefix(core: string): string {
  return applyEntityPrefix(core, CELL_PREFIX)
}

export type ResolveCellNamesResult = ResolvePrefixedNamesResult

export function resolveCellNames(
  input: string,
  count: number,
  existingNames: string[],
): ResolveCellNamesResult {
  return resolvePrefixedNames({
    input,
    count,
    existingNames,
    prefix: CELL_PREFIX,
    emptyError: 'Введите название ячейки',
    countError: 'Укажите количество ячеек',
    duplicateError: 'Такое название уже есть',
    exhaustedError: 'Не удалось подобрать свободные названия',
  })
}

export { normalizeLookalikeName }
