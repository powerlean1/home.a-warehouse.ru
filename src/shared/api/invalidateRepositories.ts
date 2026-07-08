import { invalidateData } from '@/shared/stores/dataInvalidationStore'
import type { Repositories } from '@/shared/api/repositories/types'

const MUTATION_METHODS = new Set([
  'create',
  'update',
  'delete',
  'createShelf',
  'createBox',
  'updateShelf',
  'updateBox',
  'deleteShelf',
  'deleteBox',
])

function wrapWithInvalidation<T extends object>(repo: T): T {
  return new Proxy(repo, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver)

      if (typeof value !== 'function' || !MUTATION_METHODS.has(String(prop))) {
        return value
      }

      return async (...args: unknown[]) => {
        const result = await (value as (...a: unknown[]) => unknown).apply(target, args)
        invalidateData()
        return result
      }
    },
  })
}

export function withInvalidation(repositories: Repositories): Repositories {
  return {
    warehouse: wrapWithInvalidation(repositories.warehouse),
    zone: wrapWithInvalidation(repositories.zone),
    container: wrapWithInvalidation(repositories.container),
    cell: wrapWithInvalidation(repositories.cell),
    item: wrapWithInvalidation(repositories.item),
  }
}
