import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { AuthMethod, AuthSession, OAuthProviderId } from '@/features/auth/model/types'
import { generateId } from '@/shared/lib/id'
import { isSessionValid, normalizeSession } from '@/shared/security/session'
import { isApiDataSource } from '@/shared/api/remote/client'

interface AuthState {
  session: AuthSession | null
  setSession: (session: AuthSession) => void
  clearSession: () => void
}

const memoryStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      session: null,
      setSession: (session) => set({ session }),
      clearSession: () => set({ session: null }),
    }),
    {
      name: 'askald-auth',
      storage: createJSONStorage(() => (isApiDataSource() ? memoryStorage : localStorage)),
      onRehydrateStorage: () => (state) => {
        if (!state?.session || isApiDataSource()) return

        const withId = state.session.sessionId
          ? state.session
          : { ...state.session, sessionId: generateId() }

        const normalized = normalizeSession(withId)
        if (!normalized) {
          state.clearSession()
          return
        }

        if (normalized !== state.session) {
          state.setSession(normalized)
        }
      },
    },
  ),
)

export const selectIsAuthenticated = (state: AuthState) => isSessionValid(state.session)

export type { AuthMethod, AuthSession, OAuthProviderId }
