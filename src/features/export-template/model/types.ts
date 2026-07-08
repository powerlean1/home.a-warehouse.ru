export interface ExportColumn {
  id: string
  label: string
}

export interface ExportTemplate {
  id: string
  name: string
  columns: ExportColumn[]
}

export interface WarehouseExportTemplateState {
  standardFrozen: boolean
  standardColumns: ExportColumn[]
  activeTemplateId: string
}
