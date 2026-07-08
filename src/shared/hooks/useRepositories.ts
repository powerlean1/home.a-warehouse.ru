import { createContext, useContext } from 'react'
import type { Repositories } from '@/shared/api/repositories/types'

export const RepositoriesContext = createContext<Repositories | null>(null)

export function useRepositories(): Repositories {
  const ctx = useContext(RepositoriesContext)
  if (!ctx) {
    throw new Error('useRepositories must be used within DataProvider')
  }
  return ctx
}

export function useWarehouseRepo() {
  return useRepositories().warehouse
}

export function useZoneRepo() {
  return useRepositories().zone
}

export function useContainerRepo() {
  return useRepositories().container
}

export function useCellRepo() {
  return useRepositories().cell
}

export function useItemRepo() {
  return useRepositories().item
}
