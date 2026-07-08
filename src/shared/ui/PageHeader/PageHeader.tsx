import { type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { IconButton, BackIcon } from '@/shared/ui/IconButton'
import { cn } from '@/shared/lib/cn'

interface PageHeaderProps {
  title: string
  subtitle?: string
  showBack?: boolean
  onBack?: () => void
  action?: ReactNode
  className?: string
}

export function PageHeader({
  title,
  subtitle,
  showBack = true,
  onBack,
  action,
  className,
}: PageHeaderProps) {
  const navigate = useNavigate()

  const handleBack = () => {
    if (onBack) {
      onBack()
    } else {
      navigate(-1)
    }
  }

  return (
    <header
      className={cn(
        'sticky top-0 z-10 flex items-center gap-3 border-b border-border bg-surface/95 backdrop-blur px-4 py-3 pt-safe',
        className,
      )}
    >
      {showBack && (
        <IconButton label="Назад" onClick={handleBack}>
          <BackIcon />
        </IconButton>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg font-semibold text-text">{title}</h1>
        {subtitle && <p className="truncate text-sm text-text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}
