import { create } from 'zustand'

interface DataInvalidationState {
  version: number
  invalidate: () => void
}

export const useDataInvalidationStore = create<DataInvalidationState>((set) => ({
  version: 0,
  invalidate: () => set((state) => ({ version: state.version + 1 })),
}))

export function invalidateData(): void {
  useDataInvalidationStore.getState().invalidate()
}
