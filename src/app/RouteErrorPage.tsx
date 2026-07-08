import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom'

export function RouteErrorPage() {
  const error = useRouteError()
  const navigate = useNavigate()

  const message = isRouteErrorResponse(error)
    ? error.statusText || error.data?.message || 'Не удалось загрузить страницу'
    : error instanceof Error
      ? error.message
      : 'Произошла непредвиденная ошибка'

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-surface px-6 text-center">
      <div>
        <p className="text-lg font-medium text-text-primary">Ошибка</p>
        <p className="mt-2 text-text-secondary">{message}</p>
      </div>
      <button
        type="button"
        onClick={() => navigate('/', { replace: true })}
        className="rounded-[30px] border border-border-soft bg-surface-muted px-5 py-3.5 text-lg font-medium text-accent-dark"
      >
        На главную
      </button>
    </div>
  )
}
