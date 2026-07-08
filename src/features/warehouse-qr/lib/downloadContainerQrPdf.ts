import { jsPDF } from 'jspdf'
import type { CreatedContainerInfo } from '@/pages/WarehouseCreatePage/types'
import type { WarehouseType } from '@/entities/warehouse'
import {
  buildCellQrPath,
  buildContainerQrUrl,
  resolveContainerQrUrl,
  type CreatedCellInfo,
} from './containerQrUrl'
import { generateQrDataUrl } from './generateQrDataUrl'
import { ensurePdfFonts } from './loadPdfFonts'
import { QR_LABEL, qrLabelColumnsOnPage } from './qrLabelLayout'
import { renderPdfTextImage } from './renderPdfTextImage'

const {
  widthMm: LABEL_WIDTH,
  heightMm: LABEL_HEIGHT,
  qrSizeMm: QR_SIZE,
  qrPaddingTopMm: QR_PADDING_TOP,
  captionGapMm: CAPTION_GAP,
  pageMarginMm: PAGE_MARGIN,
  gapMm: LABEL_GAP,
  captionFontSize: CAPTION_FONT_SIZE,
} = QR_LABEL

function containerTypeLabel(type: WarehouseType, count: number): string {
  if (type === 'shelves') {
    return count === 1 ? 'стеллаж' : count < 5 ? 'стеллажа' : 'стеллажей'
  }

  return count === 1 ? 'коробка' : count < 5 ? 'коробки' : 'коробок'
}

function safeFileName(value: string): string {
  return value.replace(/[^\w\u0400-\u04FF-]+/g, '_').slice(0, 40) || 'qr-code'
}

function addTextImage(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  options: {
    fontSizePt: number
    fontWeight?: 'normal' | 'bold'
    maxWidthMm: number
    align?: 'left' | 'center'
  },
): number {
  const image = renderPdfTextImage(text, options)
  const drawX = options.align === 'center' ? x - image.widthMm / 2 : x

  doc.addImage(image.dataUrl, 'PNG', drawX, y, image.widthMm, image.heightMm)
  return image.heightMm
}

async function drawContainerLabel(
  doc: jsPDF,
  warehouseId: string,
  container: CreatedContainerInfo,
  x: number,
  y: number,
): Promise<void> {
  const qrUrl = container.qrCode
    ? resolveContainerQrUrl(container.qrCode)
    : buildContainerQrUrl(warehouseId, container.id)
  const qrDataUrl = await generateQrDataUrl(qrUrl)
  const qrX = x + (LABEL_WIDTH - QR_SIZE) / 2
  const qrY = y + QR_PADDING_TOP

  doc.setDrawColor(230, 230, 230)
  doc.roundedRect(x, y, LABEL_WIDTH, LABEL_HEIGHT, 3, 3)

  doc.addImage(qrDataUrl, 'PNG', qrX, qrY, QR_SIZE, QR_SIZE)

  const captionY = qrY + QR_SIZE + CAPTION_GAP
  addTextImage(doc, container.name, x + LABEL_WIDTH / 2, captionY, {
    fontSizePt: CAPTION_FONT_SIZE,
    fontWeight: 'bold',
    maxWidthMm: LABEL_WIDTH - 8,
    align: 'center',
  })
}

function openPdfInNewTab(doc: jsPDF, _fileName: string): void {
  const url = URL.createObjectURL(doc.output('blob'))
  const tab = window.open(url, '_blank', 'noopener,noreferrer')

  if (!tab) {
    URL.revokeObjectURL(url)
    throw new Error('Не удалось открыть PDF. Разрешите всплывающие окна.')
  }

  window.setTimeout(() => URL.revokeObjectURL(url), 120_000)
}

export async function downloadSingleContainerQrPdf(
  warehouseId: string,
  container: CreatedContainerInfo,
): Promise<void> {
  await ensurePdfFonts()

  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const x = (pageWidth - LABEL_WIDTH) / 2
  const y = 50

  await drawContainerLabel(doc, warehouseId, container, x, y)
  openPdfInNewTab(doc, `${safeFileName(container.name)}-qr.pdf`)
}

export async function downloadContainerQrPdf(options: {
  warehouseId: string
  warehouseName: string
  type: WarehouseType
  containers: CreatedContainerInfo[]
}): Promise<void> {
  const { warehouseId, warehouseName, type, containers } = options

  if (containers.length === 0) return

  await ensurePdfFonts()

  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const columns = qrLabelColumnsOnPage(pageWidth)
  let column = 0
  let x = PAGE_MARGIN
  let y = PAGE_MARGIN

  y += addTextImage(doc, `Склад «${warehouseName}»`, PAGE_MARGIN, y, {
    fontSizePt: 16,
    fontWeight: 'bold',
    maxWidthMm: pageWidth - PAGE_MARGIN * 2,
  })
  y += 2

  y += addTextImage(
    doc,
    `QR-коды для ${containers.length} ${containerTypeLabel(type, containers.length)}`,
    PAGE_MARGIN,
    y,
    {
      fontSizePt: 11,
      maxWidthMm: pageWidth - PAGE_MARGIN * 2,
    },
  )
  y += 8

  for (const container of containers) {
    if (y + LABEL_HEIGHT > pageHeight - PAGE_MARGIN) {
      doc.addPage()
      x = PAGE_MARGIN
      y = PAGE_MARGIN
      column = 0
    }

    await drawContainerLabel(doc, warehouseId, container, x, y)

    column += 1

    if (column >= columns) {
      column = 0
      x = PAGE_MARGIN
      y += LABEL_HEIGHT + LABEL_GAP
    } else {
      x += LABEL_WIDTH + LABEL_GAP
    }
  }

  openPdfInNewTab(doc, `${safeFileName(warehouseName)}-qr-codes.pdf`)
}

async function drawCellLabel(
  doc: jsPDF,
  cell: CreatedCellInfo,
  x: number,
  y: number,
): Promise<void> {
  const qrUrl = resolveContainerQrUrl(cell.qrCode)
  const qrDataUrl = await generateQrDataUrl(qrUrl)
  const qrX = x + (LABEL_WIDTH - QR_SIZE) / 2
  const qrY = y + QR_PADDING_TOP

  doc.setDrawColor(230, 230, 230)
  doc.roundedRect(x, y, LABEL_WIDTH, LABEL_HEIGHT, 3, 3)

  doc.addImage(qrDataUrl, 'PNG', qrX, qrY, QR_SIZE, QR_SIZE)

  const captionY = qrY + QR_SIZE + CAPTION_GAP
  addTextImage(doc, cell.name, x + LABEL_WIDTH / 2, captionY, {
    fontSizePt: CAPTION_FONT_SIZE,
    fontWeight: 'bold',
    maxWidthMm: LABEL_WIDTH - 8,
    align: 'center',
  })
}

export async function downloadCellQrPdf(options: {
  warehouseId: string
  warehouseName: string
  cells: CreatedCellInfo[]
}): Promise<void> {
  const { warehouseId, warehouseName, cells } = options

  if (cells.length === 0) return

  await ensurePdfFonts()

  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const columns = qrLabelColumnsOnPage(pageWidth)
  let column = 0
  let x = PAGE_MARGIN
  let y = PAGE_MARGIN

  y += addTextImage(doc, `Склад «${warehouseName}»`, PAGE_MARGIN, y, {
    fontSizePt: 16,
    fontWeight: 'bold',
    maxWidthMm: pageWidth - PAGE_MARGIN * 2,
  })
  y += 2

  y += addTextImage(
    doc,
    `QR-коды для ${cells.length} ${cells.length === 1 ? 'ячейки' : cells.length < 5 ? 'ячеек' : 'ячеек'}`,
    PAGE_MARGIN,
    y,
    {
      fontSizePt: 11,
      maxWidthMm: pageWidth - PAGE_MARGIN * 2,
    },
  )
  y += 8

  for (const cell of cells) {
    if (y + LABEL_HEIGHT > pageHeight - PAGE_MARGIN) {
      doc.addPage()
      x = PAGE_MARGIN
      y = PAGE_MARGIN
      column = 0
    }

    await drawCellLabel(
      doc,
      {
        ...cell,
        qrCode: cell.qrCode || buildCellQrPath(warehouseId, cell.shelfId, cell.id),
      },
      x,
      y,
    )

    column += 1

    if (column >= columns) {
      column = 0
      x = PAGE_MARGIN
      y += LABEL_HEIGHT + LABEL_GAP
    } else {
      x += LABEL_WIDTH + LABEL_GAP
    }
  }

  openPdfInNewTab(doc, `${safeFileName(warehouseName)}-cell-qr-codes.pdf`)
}
