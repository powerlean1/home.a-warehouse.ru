import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { ModularWindow, ModularWindowStickyFooter } from '@/shared/ui/ModularWindow'

interface BackupExportModalProps {
  open: boolean
  warehouseName: string
  loading?: boolean
  onClose: () => void
  onConfirm: (password: string) => void | Promise<void>
}

export function BackupExportModal({
  open,
  warehouseName,
  loading = false,
  onClose,
  onConfirm,
}: BackupExportModalProps) {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')

  const reset = () => {
    setPassword('')
    setConfirmPassword('')
    setError('')
  }

  const handleClose = () => {
    if (loading) return
    reset()
    onClose()
  }

  const handleSubmit = async () => {
    if (password.length < 8) {
      setError('Пароль должен быть не короче 8 символов')
      return
    }
    if (password !== confirmPassword) {
      setError('Пароли не совпадают')
      return
    }

    setError('')
    await onConfirm(password)
    reset()
  }

  return (
    <ModularWindow open={open} onClose={handleClose}>
      <div className="flex flex-col gap-4 p-6 pb-0">
        <div>
          <h2 className="text-xl font-semibold text-text">Зашифрованный backup</h2>
          <p className="mt-2 text-sm text-text-secondary">
            Склад «{warehouseName}» будет сохранён в зашифрованный файл. Без пароля открыть его
            нельзя. Пароль не восстанавливается.
          </p>
        </div>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-text">Пароль</span>
          <input
            type="password"
            autoComplete="new-password"
            className="rounded-2xl border border-border bg-surface px-4 py-3 text-base outline-none focus:border-text-link"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={loading}
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-text">Повторите пароль</span>
          <input
            type="password"
            autoComplete="new-password"
            className="rounded-2xl border border-border bg-surface px-4 py-3 text-base outline-none focus:border-text-link"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            disabled={loading}
          />
        </label>

        {error && (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        )}
      </div>

      <ModularWindowStickyFooter className="px-6">
        <div className="flex gap-3">
          <Button variant="secondary" className="flex-1" onClick={handleClose} disabled={loading}>
            Отмена
          </Button>
          <Button className="flex-1" onClick={() => void handleSubmit()} disabled={loading}>
            {loading ? 'Сохранение…' : 'Скачать'}
          </Button>
        </div>
      </ModularWindowStickyFooter>
    </ModularWindow>
  )
}
