import { useState } from 'react'
import { cn } from '@/shared/lib/cn'
import { oauthProviders } from '@/features/auth/api/oauth'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { OAuthProviderButton } from '@/features/auth/ui/OAuthProviderButton'
import type { OAuthProviderId } from '@/features/auth/model/types'
import { saveConsent } from '@/shared/legal'

/** Figma: Яндекс сверху, ВКонтакте снизу (gap 12px) */
const OAUTH_PROVIDER_ORDER: OAuthProviderId[] = ['yandex', 'vk']

interface OAuthLoginPanelProps {
  className?: string
}

export function OAuthLoginPanel({ className }: OAuthLoginPanelProps) {
  const { loginWithOAuth, loading } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const [activeProvider, setActiveProvider] = useState<OAuthProviderId | null>(null)

  async function handleProviderClick(provider: OAuthProviderId) {
    saveConsent()
    setError(null)
    setActiveProvider(provider)
    const authError = await loginWithOAuth(provider)
    if (authError) setError(authError)
    setActiveProvider(null)
  }

  return (
    <div className={cn('flex w-full flex-col gap-[12px]', className)}>
      {OAUTH_PROVIDER_ORDER.map((providerId) => {
        const provider = oauthProviders[providerId]
        const isBusy = loading && activeProvider === providerId
        const nodeId = providerId === 'yandex' ? '6:5018' : '6:5019'

        return (
          <OAuthProviderButton
            key={providerId}
            data-node-id={nodeId}
            label={isBusy ? 'Перенаправление…' : provider.config.label}
            iconSrc={provider.config.iconSrc}
            disabled={loading}
            onClick={() => handleProviderClick(providerId)}
          />
        )
      })}

      {error && <p className="px-1 text-sm text-danger">{error}</p>}
    </div>
  )
}
