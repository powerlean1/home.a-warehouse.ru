// url=PENDING — replace after creating Button component in Figma via /figma-generate-library
// source=src/shared/ui/Button/Button.tsx
// component=Button
import figma from 'figma'

const instance = figma.selectedInstance
const label = instance.getString('Label')
const variant = instance.getEnum('Variant', {
  Primary: 'primary',
  Secondary: 'secondary',
  Ghost: 'ghost',
  Danger: 'danger',
})
const size = instance.getEnum('Size', {
  Small: 'sm',
  Medium: 'md',
  Large: 'lg',
})
const disabled = instance.getBoolean('Disabled')
const fullWidth = instance.getBoolean('Full width')

export default {
  example: figma.code`<Button variant={${variant}} size={${size}} disabled={${disabled}}${fullWidth ? ' fullWidth' : ''}>${label}</Button>`,
  imports: ["import { Button } from '@/shared/ui/Button'"],
  id: 'button',
}
