import {
  DEFAULT_EXPORT_TEMPLATE_ID,
  deleteExportTemplate,
  getStandardTemplate,
  listExportTemplates,
  saveExportTemplate,
  type ExportColumn,
  type ExportTemplate,
} from '@/features/export-template'

/** @deprecated Use getStandardTemplate(warehouseId) */
export function getDefaultExportTemplate(): ExportTemplate {
  return getStandardTemplate('')
}

export { DEFAULT_EXPORT_TEMPLATE_ID, deleteExportTemplate, listExportTemplates, saveExportTemplate }
export type { ExportColumn, ExportTemplate }

export const DEFAULT_EXPORT_COLUMNS = getStandardTemplate('').columns
