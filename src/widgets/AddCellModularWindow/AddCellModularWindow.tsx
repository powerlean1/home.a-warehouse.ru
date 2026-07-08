import { useEffect, useState } from 'react'

import type { Cell } from '@/entities/cell'
import { useCellRepo } from '@/shared/hooks/useRepositories'
import { ItemFormField, ItemFormInput } from '@/shared/ui/ItemFormField'
import { ModularWindow, ModularWindowStickyFooter } from '@/shared/ui/ModularWindow'

interface AddCellModularWindowProps {
  open: boolean
  onClose: () => void
  shelfId: string
  onSuccess?: (cell: Cell) => void
}

export function AddCellModularWindow({
  open,
  onClose,
  shelfId,
  onSuccess,
}: AddCellModularWindowProps) {
  const cellRepo = useCellRepo()

  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const resetForm = () => {
    setName('')
    setError('')
    setLoading(false)
  }

  useEffect(() => {
    if (!open) return
    resetForm()
  }, [open])

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Введите название ячейки')
      return
    }

    setLoading(true)
    setError('')

    try {
      const cell = await cellRepo.create({ shelfId, name: name.trim() })
      onSuccess?.(cell)
      handleClose()
    } catch (err) {
      console.error('Failed to add cell:', err)
      setError('Не удалось добавить ячейку')
      setLoading(false)
    }
  }

  return (
    <ModularWindow open={open} onClose={handleClose}>
      <div className="flex flex-col gap-8 px-3 pt-8">
        <h2 className="px-3 text-page-title font-medium text-accent-dark">Добавление ячейки</h2>

        <ItemFormField label="Название ячейки">
          <ItemFormInput
            value={name}
            onChange={setName}
            placeholder="Например, А-1"
          />
        </ItemFormField>

        {error && <p className="px-3 text-sm text-danger">{error}</p>}
      </div>

      <ModularWindowStickyFooter>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="flex h-[62px] w-full items-center justify-center rounded-[30px] bg-accent-dark text-page-heading font-medium text-white shadow-[0_0_2px_rgba(0,0,0,0.1)] active:scale-[0.98] transition-transform disabled:opacity-60"
        >
          {loading ? 'Добавление…' : 'Добавить'}
        </button>
      </ModularWindowStickyFooter>
    </ModularWindow>
  )
}
