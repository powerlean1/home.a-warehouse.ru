import { type ReactNode, useEffect, useState } from 'react'
import { fetchAuthMe } from '@/features/auth/api/apiAuthService'
import { repositories } from '@/shared/api'
import { purgeExpiredExportPhotoTokens } from '@/shared/api/exportPhotoTokenService'
import { ensureDefaultWarehouse } from '@/shared/api/local/ensureDefaultWarehouse'
import { isApiDataSource } from '@/shared/api/remote/client'
import { RepositoriesContext } from '@/shared/hooks/useRepositories'
import { generateId, nowIso } from '@/shared/lib/id'
import { SESSION_TTL_MS } from '@/shared/security/constants'
import { isSessionValid } from '@/shared/security/session'
import { useAuthStore } from '@/shared/stores/authStore'
import { MOCK_USER, useUserStore } from '@/shared/stores/userStore'

function ensureDevAuth() {
  if (!import.meta.env.DEV || isApiDataSource()) return

  const { session, setSession } = useAuthStore.getState()
  if (isSessionValid(session)) return

  setSession({
    userId: MOCK_USER.id,
    sessionId: generateId(),
    method: 'oauth',
    provider: 'vk',
    createdAt: nowIso(),
    expiresAt: Date.now() + SESSION_TTL_MS,
  })
  useUserStore.getState().setUser(MOCK_USER)
}

interface DataProviderProps {
  children: ReactNode
}

export function DataProvider({ children }: DataProviderProps) {
  const [ready, setReady] = useState(false)
  const setSession = useAuthStore((s) => s.setSession)
  const clearSession = useAuthStore((s) => s.clearSession)
  const setUser = useUserStore((s) => s.setUser)

  useEffect(() => {
    async function bootstrap() {
      if (isApiDataSource()) {
        const auth = await fetchAuthMe()
        if (auth) {
          setSession(auth.session)
          setUser(auth.user)
        } else {
          clearSession()
        }
      } else {
        ensureDevAuth()
        await Promise.all([ensureDefaultWarehouse(), purgeExpiredExportPhotoTokens()])
      }
    }

    void bootstrap().finally(() => setReady(true))
  }, [clearSession, setSession, setUser])

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-accent-dark border-t-transparent" />
      </div>
    )
  }

  return (
    <RepositoriesContext.Provider value={repositories}>
      {children}
    </RepositoriesContext.Provider>
  )
}
