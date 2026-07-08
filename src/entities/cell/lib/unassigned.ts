export const UNASSIGNED_CELL_ID = '__unassigned__'

export const DEFAULT_UNASSIGNED_CELL_LABEL = 'Без ячейки'

export function getUnassignedCellLabel(shelf?: { unassignedLabel?: string }): string {
  const label = shelf?.unassignedLabel?.trim()
  return label || DEFAULT_UNASSIGNED_CELL_LABEL
}
