import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Html5Qrcode } from 'html5-qrcode'
import { useRepositories } from '@/shared/hooks/useRepositories'
import { buildQrNavigationPath } from '../lib/buildQrNavigationPath'
import { parseQrPayload, type QrNavigationTarget } from '../lib/parseQrPayload'
import { resolveQrLabel } from '../lib/resolveQrLabel'
import { validateQrTarget } from '../lib/validateQrTarget'

interface QrScanOverlayProps {
  open: boolean
  onClose: () => void
  onContinue: (target: QrNavigationTarget) => void
}

type ScanPhase = 'scanning' | 'found' | 'invalid'

const SCANNER_CONFIG = {
  fps: 10,
  qrbox: { width: 250, height: 250 },
  aspectRatio: 1,
} as const

export function QrScanOverlay({ open, onClose, onContinue }: QrScanOverlayProps) {
  const repos = useRepositories()
  const readerId = useId().replace(/:/g, '')
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const handlingRef = useRef(false)
  const [phase, setPhase] = useState<ScanPhase>('scanning')
  const [target, setTarget] = useState<QrNavigationTarget | null>(null)
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')

  const stopScanner = useCallback(async () => {
    const scanner = scannerRef.current
    if (!scanner) return

    try {
      if (scanner.isScanning) {
        await scanner.stop()
      }
    } catch {
      // Camera may already be stopped.
    }

    scannerRef.current = null
  }, [])

  const resetState = useCallback(() => {
    handlingRef.current = false
    setPhase('scanning')
    setTarget(null)
    setLabel('')
    setError('')
  }, [])

  const startScanner = useCallback(async () => {
    await stopScanner()
    handlingRef.current = false

    const scanner = new Html5Qrcode(readerId)
    scannerRef.current = scanner

    await scanner.start(
      { facingMode: 'environment' },
      SCANNER_CONFIG,
      (decodedText) => {
        if (handlingRef.current) return
        handlingRef.current = true

        void (async () => {
          const parsed = parseQrPayload(decodedText)
          if (!parsed) {
            await stopScanner()
            setPhase('invalid')
            setError('QR-код не распознан. Наведите камеру на код стеллажа или коробки.')
            return
          }

          try {
            const validation = await validateQrTarget(repos, parsed)
            if (!validation.valid) {
              await stopScanner()
              setPhase('invalid')
              setError(validation.error)
              return
            }

            if (parsed.type === 'container') {
              await stopScanner()
              onContinue(parsed)
              return
            }

            const resolvedLabel = await resolveQrLabel(repos, parsed)
            await stopScanner()
            setTarget(parsed)
            setLabel(resolvedLabel)
            setPhase('found')
          } catch {
            await stopScanner()
            setPhase('invalid')
            setError('Не удалось загрузить данные по QR-коду.')
          }
        })()
      },
      () => {},
    )
  }, [onContinue, readerId, repos, stopScanner])

  useEffect(() => {
    if (!open) {
      void stopScanner()
      resetState()
      return
    }

    resetState()
    void startScanner().catch(() => {
      setPhase('invalid')
      setError('Не удалось открыть камеру. Разрешите доступ в настройках браузера.')
    })

    return () => {
      void stopScanner()
    }
  }, [open, resetState, startScanner, stopScanner])

  const handleRetry = () => {
    resetState()
    void startScanner().catch(() => {
      setPhase('invalid')
      setError('Не удалось открыть камеру. Разрешите доступ в настройках браузера.')
    })
  }

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-black pb-safe">
      <div className="flex items-center justify-between px-5 pt-5">
        <h2 className="text-lg font-semibold text-white">Сканирование QR</h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-4 py-2 text-sm font-medium text-white/80 active:scale-95 transition-transform"
        >
          Закрыть
        </button>
      </div>

      <div className="relative mx-auto mt-6 w-full max-w-md flex-1 px-5">
        <div
          id={readerId}
          className="overflow-hidden rounded-[30px] [&_video]:rounded-[30px] [&_img]:hidden"
        />

        {phase === 'scanning' && (
          <p className="mt-4 text-center text-sm text-white/70">
            Наведите камеру на QR-код стеллажа или коробки
          </p>
        )}
      </div>

      {phase === 'found' && target && (
        <div className="animate-slide-up border-t border-white/10 bg-surface px-5 pb-8 pt-6">
          <p className="text-sm text-text-subtle">Найдено</p>
          <p className="mt-1 text-lg font-semibold text-text">{label}</p>
          <p className="mt-1 text-xs text-text-subtle">{buildQrNavigationPath(target)}</p>
          <button
            type="button"
            onClick={() => onContinue(target)}
            className="mt-6 flex h-[62px] w-full items-center justify-center rounded-[30px] bg-accent-dark text-page-heading font-medium text-white shadow-[0_0_2px_rgba(0,0,0,0.1)] active:scale-[0.98] transition-transform"
          >
            Продолжить
          </button>
        </div>
      )}

      {phase === 'invalid' && (
        <div className="animate-slide-up border-t border-white/10 bg-surface px-5 pb-8 pt-6">
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-6 flex h-[62px] w-full items-center justify-center rounded-[30px] bg-accent-dark text-page-heading font-medium text-white shadow-[0_0_2px_rgba(0,0,0,0.1)] active:scale-[0.98] transition-transform"
          >
            Сканировать снова
          </button>
        </div>
      )}
    </div>,
    document.body,
  )
}
