import { liveQuery } from 'dexie'
import { useEffect, useState } from 'react'

import { isApiDataSource } from '@/shared/api/remote/client'
import { useDataInvalidationStore } from '@/shared/stores/dataInvalidationStore'

export function useLiveQuery<T>(
  querier: () => T | Promise<T>,
  deps: unknown[] = [],
): T | undefined {
  const [value, setValue] = useState<T | undefined>()
  const invalidationVersion = useDataInvalidationStore((s) => s.version)
  const useDexieLiveQuery = !isApiDataSource()

  useEffect(() => {
    if (useDexieLiveQuery) {
      const observable = liveQuery(querier)
      const subscription = observable.subscribe({
        next: setValue,
        error: (error) => console.error('useLiveQuery error:', error),
      })

      return () => subscription.unsubscribe()
    }

    let cancelled = false

    Promise.resolve(querier())
      .then((result) => {
        if (!cancelled) setValue(result)
      })
      .catch((error) => console.error('useLiveQuery error:', error))

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- querier identity is caller-controlled via deps
  }, [...deps, invalidationVersion, useDexieLiveQuery])

  return value
}
