// url=PENDING — replace after creating Card component in Figma via /figma-generate-library
// source=src/shared/ui/Card/Card.tsx
// component=Card
import figma from 'figma'

const instance = figma.selectedInstance
const interactive = instance.getBoolean('Interactive')

export default {
  example: figma.code`<Card${interactive ? ' interactive' : ''}>Content</Card>`,
  imports: ["import { Card } from '@/shared/ui/Card'"],
  id: 'card',
  metadata: {
    nestable: true,
  },
}
