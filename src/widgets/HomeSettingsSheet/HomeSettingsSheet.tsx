import { useState } from 'react'
import { useAuth } from '@/features/auth'
import { PLAN_LABELS, type User } from '@/entities/user'
import { Avatar } from '@/shared/ui/Avatar'
import { Button } from '@/shared/ui/Button'
import { Sheet } from '@/shared/ui/Sheet'

interface HomeSettingsSheetProps {
  open: boolean
  user: User
  onClose: () => void
}

export function HomeSettingsSheet({ open, user, onClose }: HomeSettingsSheetProps) {
  const { logout } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
    } finally {
      setLoggingOut(false)
      onClose()
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Мой профиль">
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-4">
          <Avatar name={user.name} src={user.avatarUrl} size="xl" />
          <div className="min-w-0">
            <p className="truncate text-lg font-medium text-text">{user.name}</p>
            <p className="text-sm text-text-muted">{PLAN_LABELS[user.plan]}</p>
          </div>
        </div>

        <Button
          variant="danger"
          size="lg"
          fullWidth
          disabled={loggingOut}
          onClick={() => void handleLogout()}
        >
          {loggingOut ? 'Выход…' : 'Выйти из аккаунта'}
        </Button>
      </div>
    </Sheet>
  )
}
