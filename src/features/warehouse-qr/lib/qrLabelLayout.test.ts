import { describe, expect, it } from 'vitest'

import { QR_LABEL, qrLabelColumnsOnPage, qrPixelSizeForMm } from './qrLabelLayout'

describe('qrPixelSizeForMm', () => {
  it('computes 300 DPI pixel size for 42 mm QR', () => {
    expect(qrPixelSizeForMm(42)).toBe(497)
  })
})

describe('qrLabelColumnsOnPage', () => {
  it('fits 3 columns on A4 width', () => {
    expect(qrLabelColumnsOnPage(QR_LABEL.a4WidthMm)).toBe(3)
  })
})
