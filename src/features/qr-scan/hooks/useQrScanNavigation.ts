import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { buildQrNavigationPath } from '../lib/buildQrNavigationPath'
import type { QrNavigationTarget } from '../lib/parseQrPayload'
import { useAppStore } from '@/shared/stores/appStore'

export function useQrScanNavigation() {
  const navigate = useNavigate()
  const setActiveWarehouseId = useAppStore((s) => s.setActiveWarehouseId)
  const [qrScanOpen, setQrScanOpen] = useState(false)

  const handleQrContinue = useCallback(
    (target: QrNavigationTarget) => {
      if (target.warehouseId) {
        setActiveWarehouseId(target.warehouseId)
      }

      setQrScanOpen(false)
      navigate(buildQrNavigationPath(target))
    },
    [navigate, setActiveWarehouseId],
  )

  return {
    qrScanOpen,
    openQrScan: () => setQrScanOpen(true),
    closeQrScan: () => setQrScanOpen(false),
    handleQrContinue,
  }
}
