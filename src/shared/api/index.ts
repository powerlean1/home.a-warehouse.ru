import { withInvalidation } from '@/shared/api/invalidateRepositories'
import { createLocalRepositories } from '@/shared/api/local/LocalRepositories'
import { createApiRepositories } from '@/shared/api/remote/ApiRepositories'
import { isApiDataSource } from '@/shared/api/remote/client'
import type { Repositories } from '@/shared/api/repositories/types'

function createRepositories(): Repositories {
  const repos = isApiDataSource() ? createApiRepositories() : createLocalRepositories()
  return withInvalidation(repos)
}

export const repositories = createRepositories()
