import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { getOAuthProvider } from '@/features/auth/api/oauth'
import type { OAuthProviderId } from '@/features/auth/model/types'
import { getApiBaseUrlForLinks, isApiDataSource } from '@/shared/api/remote/client'
import { MobileLayout } from '@/shared/ui/MobileLayout'
import { PageTransition } from '@/shared/ui/PageTransition'
import { useAuthStore } from '@/shared/stores/authStore'
import { useUserStore } from '@/shared/stores/userStore'

interface OAuthCallbackPageProps {
  provider: OAuthProviderId
}

export function OAuthCallbackPage({ provider }: OAuthCallbackPageProps) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const setSession = useAuthStore((state) => state.setSession)
  const setUser = useUserStore((state) => state.setUser)
  const [error, setError] = useState<string | null>(null)
  const startedRef = useRef(false)

  useEffect(() => {
    let cancelled = false

    async function completeLogin() {
      if (startedRef.current) return
      startedRef.current = true

      if (isApiDataSource()) {
        const query = searchParams.toString()
        const target = `${getApiBaseUrlForLinks()}/auth/${provider}/callback${query ? `?${query}` : ''}`
        window.location.replace(target)
        return
      }

      const oauthProvider = getOAuthProvider(provider)

      if (!oauthProvider.handleCallback) {
        if (!cancelled) {
          setError('Провайдер не поддерживает callback-авторизацию.')
        }
        return
      }

      try {
        const result = await oauthProvider.handleCallback(`?${searchParams.toString()}`)
        if (cancelled) return

        setSession(result.session)
        setUser(result.user)
        navigate(result.returnTo, { replace: true })
      } catch (callbackError) {
        if (cancelled) return
        const message =
          callbackError instanceof Error ? callbackError.message : 'Не удалось завершить вход.'
        setError(message)
      }
    }

    void completeLogin()

    return () => {
      cancelled = true
    }
  }, [navigate, provider, searchParams, setSession, setUser])

  return (
    <MobileLayout className="h-dvh max-h-dvh overflow-hidden">
      <PageTransition>
        <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 bg-surface px-login pb-login pt-login text-center">
          {!error ? (
            <p className="text-base font-medium text-text">Завершаем вход…</p>
          ) : (
            <>
              <p className="text-base font-medium text-danger">{error}</p>
              <Link
                to="/login"
                className="text-base font-medium text-text-legal underline decoration-text-legal underline-offset-2"
              >
                Вернуться ко входу
              </Link>
            </>
          )}
        </main>
      </PageTransition>
    </MobileLayout>
  )
}
