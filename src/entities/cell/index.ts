export type { Cell, CreateCellDto } from './model/types'
export {
  DEFAULT_UNASSIGNED_CELL_LABEL,
  getUnassignedCellLabel,
  UNASSIGNED_CELL_ID,
} from './lib/unassigned'
export { applyCellPrefix, resolveCellNames, stripCellPrefix } from './lib/resolveCellNames'
export type { ResolveCellNamesResult } from './lib/resolveCellNames'