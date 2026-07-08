import robotoRegularWoff2 from '@fontsource/roboto/files/roboto-cyrillic-400-normal.woff2?url'
import robotoBoldWoff2 from '@fontsource/roboto/files/roboto-cyrillic-700-normal.woff2?url'

export const PDF_FONT_FAMILY = 'RobotoPdf'

let fontsReady: Promise<void> | null = null

async function loadPdfFonts(): Promise<void> {
  const regular = new FontFace(PDF_FONT_FAMILY, `url(${robotoRegularWoff2})`, { weight: '400' })
  const bold = new FontFace(PDF_FONT_FAMILY, `url(${robotoBoldWoff2})`, { weight: '700' })

  await Promise.all([regular.load(), bold.load()])
  document.fonts.add(regular)
  document.fonts.add(bold)
  await document.fonts.ready
}

export function ensurePdfFonts(): Promise<void> {
  if (!fontsReady) {
    fontsReady = loadPdfFonts()
  }

  return fontsReady
}
