import { useState } from 'react'
import { useAuth } from '@/features/auth'
import { PLAN_LABELS, type User } from '@/entities/user'
import { Avatar } from '@/shared/ui/Avatar'
import { Button } from '@/shared/ui/Button'
import { Sheet } from '@/shared/ui/Sheet'

interface ProfileHeaderProps {
  user: User
}

export function ProfileHeader({ user }: ProfileHeaderProps) {
  const { logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await logout()
    } finally {
      setLoggingOut(false)
      setMenuOpen(false)
    }
  }

  return (
    <>
      <div className="flex items-center gap-5 animate-fade-in">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          className="shrink-0 rounded-full transition-transform active:scale-95"
          aria-label="Открыть меню профиля"
        >
          <Avatar
            name={user.name}
            src={user.avatarUrl}
            size="xl"
          />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-page-heading font-medium leading-normal text-text">
            {user.name}
          </h1>
          <p className="text-card-title font-medium leading-normal text-text-muted">
            {PLAN_LABELS[user.plan]}
          </p>
        </div>
      </div>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title={user.name}>
        <div className="flex flex-col gap-3">
          <p className="text-sm text-text-muted">{PLAN_LABELS[user.plan]}</p>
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
    </>
  )
}
