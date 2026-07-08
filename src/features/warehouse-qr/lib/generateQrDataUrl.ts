import QRCode from 'qrcode'

import { QR_LABEL, qrPixelSizeForMm } from './qrLabelLayout'

export async function generateQrDataUrl(
  value: string,
  sizeMm = QR_LABEL.qrSizeMm,
): Promise<string> {
  const pixelSize = qrPixelSizeForMm(sizeMm)

  return QRCode.toDataURL(value, {
    width: pixelSize,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#000000',
      light: '#ffffff',
    },
  })
}
