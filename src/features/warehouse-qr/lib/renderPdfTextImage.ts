import { PDF_FONT_FAMILY } from './loadPdfFonts'

const TEXT_RENDER_SCALE = 4
const PT_TO_MM = 0.352778

export interface PdfTextImage {
  dataUrl: string
  widthMm: number
  heightMm: number
}

function mmToRenderPx(mm: number): number {
  return (mm / 25.4) * 96 * TEXT_RENDER_SCALE
}

function renderPxToMm(px: number): number {
  return (px / TEXT_RENDER_SCALE / 96) * 25.4
}

function ptToMm(pt: number): number {
  return pt * PT_TO_MM
}

function splitTextToLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidthPx: number,
): string[] {
  const lines: string[] = []

  for (const paragraph of text.split('\n')) {
    const words = paragraph.split(/\s+/).filter(Boolean)

    if (words.length === 0) {
      lines.push('')
      continue
    }

    let current = ''

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word

      if (ctx.measureText(candidate).width <= maxWidthPx) {
        current = candidate
        continue
      }

      if (current) {
        lines.push(current)
        current = ''
      }

      if (ctx.measureText(word).width <= maxWidthPx) {
        current = word
        continue
      }

      let chunk = ''
      for (const char of word) {
        const nextChunk = `${chunk}${char}`
        if (ctx.measureText(nextChunk).width > maxWidthPx && chunk) {
          lines.push(chunk)
          chunk = char
        } else {
          chunk = nextChunk
        }
      }

      current = chunk
    }

    if (current) {
      lines.push(current)
    }
  }

  return lines.length > 0 ? lines : ['']
}

export function renderPdfTextImage(
  text: string,
  options: {
    fontSizePt: number
    fontWeight?: 'normal' | 'bold'
    maxWidthMm: number
    align?: 'left' | 'center'
  },
): PdfTextImage {
  const { fontSizePt, fontWeight = 'normal', maxWidthMm, align = 'left' } = options
  const fontSizeMm = ptToMm(fontSizePt)
  const fontSizePx = mmToRenderPx(fontSizeMm)
  const maxWidthPx = mmToRenderPx(maxWidthMm)
  const lineHeightPx = fontSizePx * 1.2

  const measureCanvas = document.createElement('canvas')
  const measureCtx = measureCanvas.getContext('2d')
  if (!measureCtx) {
    throw new Error('Canvas is not available')
  }

  measureCtx.font = `${fontWeight} ${fontSizePx}px ${PDF_FONT_FAMILY}, sans-serif`
  const lines = splitTextToLines(measureCtx, text, maxWidthPx)
  const heightPx = lines.length * lineHeightPx
  const widthPx = maxWidthPx

  const canvas = document.createElement('canvas')
  canvas.width = widthPx
  canvas.height = Math.max(1, Math.ceil(heightPx))
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas is not available')
  }

  ctx.font = `${fontWeight} ${fontSizePx}px ${PDF_FONT_FAMILY}, sans-serif`
  ctx.fillStyle = '#000000'
  ctx.textBaseline = 'top'

  lines.forEach((line, index) => {
    const lineWidth = ctx.measureText(line).width
    const x = align === 'center' ? (widthPx - lineWidth) / 2 : 0
    ctx.fillText(line, x, index * lineHeightPx)
  })

  return {
    dataUrl: canvas.toDataURL('image/png'),
    widthMm: renderPxToMm(widthPx),
    heightMm: renderPxToMm(canvas.height),
  }
}
