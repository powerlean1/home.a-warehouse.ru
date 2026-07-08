import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { User } from '@/entities/user'
import { isApiDataSource } from '@/shared/api/remote/client'

export const MOCK_USER: User = {
  id: 'user-1',
  name: 'Александр',
  avatarUrl: undefined,
  plan: 'pro_plus',
}

const GUEST_USER: User = {
  id: '',
  name: '',
  plan: 'free',
}

const memoryStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
}

interface UserState {
  user: User
  setUser: (user: User) => void
  resetUser: () => void
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      user: GUEST_USER,
      setUser: (user) => set({ user }),
      resetUser: () => set({ user: GUEST_USER }),
    }),
    {
      name: 'askald-user',
      storage: createJSONStorage(() => (isApiDataSource() ? memoryStorage : localStorage)),
    },
  ),
)