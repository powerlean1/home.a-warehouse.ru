import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { selectIsAuthenticated, useAuthStore } from '@/shared/stores/authStore'
import { isSessionValid } from '@/shared/security/session'

export function AuthGuard() {
  const session = useAuthStore((state) => state.session)
  const clearSession = useAuthStore((state) => state.clearSession)
  const isAuthenticated = useAuthStore(selectIsAuthenticated)
  const location = useLocation()

  useEffect(() => {
    if (session && !isSessionValid(session)) {
      clearSession()
    }
  }, [session, clearSession])

  if (!isAuthenticated) {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
    )
  }

  return <Outlet />
}
