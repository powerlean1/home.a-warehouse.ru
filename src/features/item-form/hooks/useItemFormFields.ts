import { useCallback, useState } from 'react'

export function useItemFormFields(initial?: {
  name?: string
  article?: string
  photo?: string
  quantity?: number
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [article, setArticle] = useState(initial?.article ?? '')
  const [photo, setPhoto] = useState<string | undefined>(initial?.photo)
  const [quantity, setQuantity] = useState(initial?.quantity ?? 0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const validateName = useCallback(() => {
    if (!name.trim()) {
      setError('Введите название товара')
      return false
    }
    return true
  }, [name])

  const resetFields = useCallback(() => {
    setName('')
    setArticle('')
    setPhoto(undefined)
    setQuantity(0)
    setError('')
    setLoading(false)
  }, [])

  return {
    name,
    setName,
    article,
    setArticle,
    photo,
    setPhoto,
    quantity,
    setQuantity,
    error,
    setError,
    loading,
    setLoading,
    validateName,
    resetFields,
  }
}
