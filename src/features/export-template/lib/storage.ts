import {
  BASE_EXPORT_COLUMNS,
  DEFAULT_EXPORT_TEMPLATE_ID,
  buildFrozenStandardColumns,
  cloneColumns,
  getParameterColumns,
  normalizeTemplateColumns,
} from './columns'
import type { ExportColumn, ExportTemplate, WarehouseExportTemplateState } from '../model/types'

const CUSTOM_TEMPLATES_KEY = 'askald-export-templates'

function warehouseStateKey(warehouseId: string): string {
  return `askald-warehouse-export-${warehouseId}`
}

const DEFAULT_WAREHOUSE_STATE: WarehouseExportTemplateState = {
  standardFrozen: false,
  standardColumns: cloneColumns(BASE_EXPORT_COLUMNS),
  activeTemplateId: DEFAULT_EXPORT_TEMPLATE_ID,
}

function readWarehouseState(warehouseId: string): WarehouseExportTemplateState {
  try {
    const raw = localStorage.getItem(warehouseStateKey(warehouseId))
    if (!raw) return { ...DEFAULT_WAREHOUSE_STATE, standardColumns: cloneColumns(BASE_EXPORT_COLUMNS) }

    const parsed = JSON.parse(raw) as WarehouseExportTemplateState
    return {
      standardFrozen: Boolean(parsed.standardFrozen),
      standardColumns: Array.isArray(parsed.standardColumns)
        ? parsed.standardColumns
        : cloneColumns(BASE_EXPORT_COLUMNS),
      activeTemplateId: parsed.activeTemplateId ?? DEFAULT_EXPORT_TEMPLATE_ID,
    }
  } catch {
    return { ...DEFAULT_WAREHOUSE_STATE, standardColumns: cloneColumns(BASE_EXPORT_COLUMNS) }
  }
}

function writeWarehouseState(warehouseId: string, state: WarehouseExportTemplateState) {
  localStorage.setItem(warehouseStateKey(warehouseId), JSON.stringify(state))
}

function readCustomTemplates(): ExportTemplate[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TEMPLATES_KEY)
    if (!raw) return []

    const parsed = JSON.parse(raw) as ExportTemplate[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeCustomTemplates(templates: ExportTemplate[]) {
  localStorage.setItem(CUSTOM_TEMPLATES_KEY, JSON.stringify(templates))
}

export function isStandardFrozen(warehouseId: string): boolean {
  return readWarehouseState(warehouseId).standardFrozen
}

export function getActiveTemplateId(warehouseId: string): string {
  return readWarehouseState(warehouseId).activeTemplateId
}

export function setActiveTemplateId(warehouseId: string, templateId: string) {
  const state = readWarehouseState(warehouseId)
  writeWarehouseState(warehouseId, { ...state, activeTemplateId: templateId })
}

export function getStandardTemplate(warehouseId: string): ExportTemplate {
  const state = readWarehouseState(warehouseId)

  return {
    id: DEFAULT_EXPORT_TEMPLATE_ID,
    name: 'Стандартный',
    columns: state.standardFrozen
      ? cloneColumns(state.standardColumns)
      : cloneColumns(BASE_EXPORT_COLUMNS),
  }
}

export function freezeStandardTemplate(warehouseId: string, paramLabels: string[]) {
  const state = readWarehouseState(warehouseId)
  if (state.standardFrozen) return

  writeWarehouseState(warehouseId, {
    ...state,
    standardFrozen: true,
    standardColumns: buildFrozenStandardColumns(paramLabels),
  })
}

export function listExportTemplates(warehouseId: string): ExportTemplate[] {
  return [getStandardTemplate(warehouseId), ...readCustomTemplates()]
}

export function getCustomTemplate(templateId: string): ExportTemplate | undefined {
  const template = readCustomTemplates().find((item) => item.id === templateId)
  if (!template) return undefined

  return {
    ...template,
    columns: normalizeTemplateColumns(template.columns),
  }
}

export function resolveActiveTemplate(warehouseId: string): ExportTemplate {
  const state = readWarehouseState(warehouseId)

  if (state.activeTemplateId === DEFAULT_EXPORT_TEMPLATE_ID) {
    return getStandardTemplate(warehouseId)
  }

  return (
    getCustomTemplate(state.activeTemplateId) ?? getStandardTemplate(warehouseId)
  )
}

export function saveExportTemplate(columns: ExportColumn[]): ExportTemplate {
  const stored = readCustomTemplates()
  const template: ExportTemplate = {
    id: `template-${Date.now()}`,
    name: `Шаблон ${stored.length + 1}`,
    columns: normalizeTemplateColumns(cloneColumns(columns)),
  }

  writeCustomTemplates([...stored, template])
  return template
}

export function updateExportTemplate(templateId: string, columns: ExportColumn[]) {
  const normalized = normalizeTemplateColumns(cloneColumns(columns))

  writeCustomTemplates(
    readCustomTemplates().map((template) =>
      template.id === templateId
        ? { ...template, columns: normalized }
        : template,
    ),
  )
}

export function deleteExportTemplate(templateId: string) {
  if (templateId === DEFAULT_EXPORT_TEMPLATE_ID) return

  writeCustomTemplates(readCustomTemplates().filter((template) => template.id !== templateId))
}

export function getAddItemParameterLabels(warehouseId: string): string[] | null {
  const active = resolveActiveTemplate(warehouseId)

  if (active.id === DEFAULT_EXPORT_TEMPLATE_ID && !isStandardFrozen(warehouseId)) {
    return null
  }

  const parameterColumns = getParameterColumns(active.columns)

  if (parameterColumns.length === 0) {
    return null
  }

  return parameterColumns.map((column) => column.label)
}
