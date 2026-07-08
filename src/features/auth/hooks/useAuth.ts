import { useCallback, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getAuthService } from '@/features/auth/api/apiAuthService'
import { revokeExportPhotoTokensBySessionId } from '@/shared/api/exportPhotoTokenService'
import type { OAuthProviderId } from '@/features/auth/model/types'
import { selectIsAuthenticated, useAuthStore } from '@/shared/stores/authStore'
import { useUserStore } from '@/shared/stores/userStore'
import { isApiDataSource } from '@/shared/api/remote/client'

export function useAuth() {
  const navigate = useNavigate()
  const location = useLocation()
  const setSession = useAuthStore((s) => s.setSession)
  const clearSession = useAuthStore((s) => s.clearSession)
  const setUser = useUserStore((s) => s.setUser)
  const resetUser = useUserStore((s) => s.resetUser)
  const isAuthenticated = useAuthStore(selectIsAuthenticated)
  const [loading, setLoading] = useState(false)
  const authService = getAuthService()

  const completeLogin = useCallback(() => {
    const from = (location.state as { from?: string } | null)?.from ?? '/'
    navigate(from, { replace: true })
  }, [location.state, navigate])

  const loginWithOAuth = useCallback(
    async (provider: OAuthProviderId) => {
      setLoading(true)
      try {
        const returnTo = (location.state as { from?: string } | null)?.from ?? '/'
        const result = await authService.loginWithOAuth(provider, { returnTo })
        if (!result.ok) {
          return result.error ?? 'OAuth недоступен'
        }
        if (result.redirecting || !result.session) {
          return null
        }
        setSession(result.session)
        if (!isApiDataSource()) {
          const { MOCK_USER } = await import('@/shared/stores/userStore')
          setUser(MOCK_USER)
        }
        completeLogin()
        return null
      } finally {
        setLoading(false)
      }
    },
    [authService, completeLogin, setSession, setUser],
  )

  const logout = useCallback(async () => {
    const sessionId = useAuthStore.getState().session?.sessionId
    if (sessionId && !isApiDataSource()) {
      await revokeExportPhotoTokensBySessionId(sessionId)
    }
    await authService.logout()
    clearSession()
    resetUser()
    navigate('/login', { replace: true })
  }, [authService, clearSession, navigate, resetUser])

  return {
    isAuthenticated,
    loading,
    loginWithOAuth,
    logout,
  }
}
