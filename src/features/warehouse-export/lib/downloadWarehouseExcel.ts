import * as XLSX from 'xlsx'

import {
  buildTemplateExcelRows,
  resolveActiveTemplate,
  type ExportColumn,
} from '@/features/export-template'
import { repositories } from '@/shared/api'
import { createPhotoExportUrls } from '@/shared/api/exportPhotoTokenService'
import { useAuthStore } from '@/shared/stores/authStore'
import { buildExportRows } from './collectWarehouseExportData'
import { downloadFile } from './downloadFile'
import { safeFileName } from './safeFileName'
import { shareOrDownloadFile } from './shareOrDownloadFile'

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

function buildWorkbookBlob(rows: Array<Record<string, string>>): Blob {
  const worksheet = XLSX.utils.json_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Склад')
  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })

  return new Blob([buffer], { type: XLSX_MIME })
}

async function buildWarehouseExcelExport(warehouseId: string, columns?: ExportColumn[]) {
  const sessionId = useAuthStore.getState().session?.sessionId
  if (!sessionId) {
    throw new Error('Not authenticated')
  }

  const data = await repositories.warehouse.exportData(warehouseId)
  if (!data) {
    throw new Error('Warehouse not found')
  }

  const photoUrlByRef = await createPhotoExportUrls(
    data.items.map((item) => item.photo),
    sessionId,
  )
  const exportRows = buildExportRows(data, photoUrlByRef)
  const templateColumns = columns ?? resolveActiveTemplate(warehouseId).columns
  const excelRows = buildTemplateExcelRows(exportRows, templateColumns)
  const blob = buildWorkbookBlob(excelRows)
  const fileName = `${safeFileName(data.warehouse.name)}-export.xlsx`

  return {
    blob,
    fileName,
    warehouseName: data.warehouse.name,
  }
}

export async function shareOrDownloadWarehouseExcel(
  warehouseId: string,
  columns?: ExportColumn[],
): Promise<void> {
  const { blob, fileName, warehouseName } = await buildWarehouseExcelExport(warehouseId, columns)

  await shareOrDownloadFile(blob, fileName, {
    title: `Экспорт: ${warehouseName}`,
    text: `Документ склада «${warehouseName}»`,
  })
}

export async function downloadWarehouseExcel(
  warehouseId: string,
  columns?: ExportColumn[],
): Promise<void> {
  const { blob, fileName } = await buildWarehouseExcelExport(warehouseId, columns)
  downloadFile(blob, fileName, XLSX_MIME)
}
