export const PRINT_DPI = 300

export const QR_LABEL = {
  widthMm: 52,
  heightMm: 62,
  qrSizeMm: 42,
  qrPaddingTopMm: 4,
  captionGapMm: 3,
  pageMarginMm: 10,
  gapMm: 6,
  captionFontSize: 11,
  a4WidthMm: 210,
} as const

export function qrPixelSizeForMm(sizeMm: number, dpi = PRINT_DPI): number {
  return Math.ceil((sizeMm / 25.4) * dpi)
}

export function qrLabelColumnsOnPage(pageWidthMm: number = QR_LABEL.a4WidthMm): number {
  const { widthMm, pageMarginMm, gapMm } = QR_LABEL
  return Math.max(
    1,
    Math.floor((pageWidthMm - pageMarginMm * 2 + gapMm) / (widthMm + gapMm)),
  )
}
