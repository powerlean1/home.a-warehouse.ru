import { useRef, useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { ModularWindow, ModularWindowStickyFooter } from '@/shared/ui/ModularWindow'
import { importWarehouseBackup } from '@/features/warehouse-export/lib/importWarehouseBackup'
import { isEncryptedBackupEnvelope } from '@/shared/security/backupCrypto'

interface BackupImportModalProps {
  open: boolean
  loading?: boolean
  onClose: () => void
  onImported: (result: { warehouseId: string; warehouseName: string }) => void
}

export function BackupImportModal({ open, loading = false, onClose, onImported }: BackupImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [password, setPassword] = useState('')
  const [needsPassword, setNeedsPassword] = useState(false)
  const [error, setError] = useState('')
  const [importing, setImporting] = useState(false)

  const reset = () => {
    setSelectedFile(null)
    setPassword('')
    setNeedsPassword(false)
    setError('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleClose = () => {
    if (loading || importing) return
    reset()
    onClose()
  }

  const inspectFile = async (file: File) => {
    setError('')
    setSelectedFile(file)

    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as unknown
      setNeedsPassword(isEncryptedBackupEnvelope(parsed))
      if (!isEncryptedBackupEnvelope(parsed)) {
        setPassword('')
      }
    } catch {
      setNeedsPassword(true)
      setError('Не удалось прочитать файл. Если backup зашифрован, введите пароль.')
    }
  }

  const handleImport = async () => {
    if (!selectedFile || importing) return

    setImporting(true)
    setError('')

    try {
      const text = await selectedFile.text()
      const result = await importWarehouseBackup(text, password)
      reset()
      onImported(result)
    } catch (importError) {
      const message = importError instanceof Error ? importError.message : 'Не удалось восстановить backup'
      setError(message)
    } finally {
      setImporting(false)
    }
  }

  const busy = loading || importing

  return (
    <ModularWindow open={open} onClose={handleClose}>
      <div className="flex flex-col gap-4 p-6 pb-0">
        <div>
          <h2 className="text-xl font-semibold text-text">Восстановить из backup</h2>
          <p className="mt-2 text-sm text-text-secondary">
            Выберите файл `.askald-backup`. Для зашифрованных копий потребуется пароль.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".askald-backup,application/json"
          className="text-sm text-text-secondary file:mr-3 file:rounded-xl file:border-0 file:bg-surface-muted file:px-4 file:py-2 file:text-sm file:font-medium file:text-text"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void inspectFile(file)
          }}
        />

        {needsPassword && (
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-text">Пароль backup</span>
            <input
              type="password"
              autoComplete="current-password"
              className="rounded-2xl border border-border bg-surface px-4 py-3 text-base outline-none focus:border-text-link"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy}
            />
          </label>
        )}

        {error && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}
      </div>

      <ModularWindowStickyFooter className="px-6">
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={handleClose} disabled={busy}>
            Отмена
          </Button>
          <Button
            className="flex-1"
            onClick={() => void handleImport()}
            disabled={busy || !selectedFile || (needsPassword && !password)}
          >
            {busy ? 'Импорт…' : 'Восстановить'}
          </Button>
        </div>
      </ModularWindowStickyFooter>
    </ModularWindow>
  )
}
