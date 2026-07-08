import { Link } from 'react-router-dom'
import { cn } from '@/shared/lib/cn'

interface AuthLegalFooterProps {
  className?: string
}

/** Figma 6:5022 — 280×40, 16px Medium, rgba(44,44,44,0.6), centered */
export function AuthLegalFooter({ className }: AuthLegalFooterProps) {
  const linkClassName =
    'underline decoration-text-legal underline-offset-2 hover:opacity-80'

  return (
    <p
      data-node-id="6:5022"
      className={cn(
        'mx-auto w-full max-w-[280px] text-center text-[16px] font-medium leading-normal',
        'text-text-legal',
        className,
      )}
    >
      Продолжая, я принимаю{' '}
      <Link to="/legal/privacy" className={linkClassName}>
        политику конфиденциальности
      </Link>
      {' и '}
      <Link to="/legal/terms" className={linkClassName}>
        лицензионное соглашение
      </Link>
    </p>
  )
}
