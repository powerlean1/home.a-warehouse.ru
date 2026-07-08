// url=PENDING — Figma nodes 6:5018 (Yandex) / 6:5019 (VK) in frame 6:4976
// source=src/features/auth/ui/OAuthProviderButton.tsx
// component=OAuthProviderButton
import figma from 'figma'

const instance = figma.selectedInstance
const label = instance.getString('Label')

export default {
  example: figma.code`<OAuthProviderButton label={${label}} iconSrc={iconSrc} onClick={() => {}} />`,
  imports: ["import { OAuthProviderButton } from '@/features/auth/ui/OAuthProviderButton'"],
  id: 'oauth-provider-button',
  metadata: {
    // Figma MCP audit (6:4976): 356×62, radius 25, border #f6f6f6, label 18px Medium
    figmaNodes: ['6:5018', '6:5019'],
  },
}
