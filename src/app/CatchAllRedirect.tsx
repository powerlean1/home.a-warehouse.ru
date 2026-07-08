import { Navigate } from 'react-router-dom'
import { selectIsAuthenticated, useAuthStore } from '@/shared/stores/authStore'

export function CatchAllRedirect() {
  const isAuthenticated = useAuthStore(selectIsAuthenticated)
  return <Navigate to={isAuthenticated ? '/' : '/login'} replace />
}
