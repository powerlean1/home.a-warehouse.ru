/**
 * Canonical design tokens for Askald Home.
 * Used by the Figma plugin (figma-generate-library) to create matching variables in Figma.
 * Values mirror src/index.css @theme block.
 */
export const askaldTokens = {
  color: {
    surface: { value: '#ffffff', css: '--color-surface', figma: 'color/surface' },
    surfaceElevated: { value: '#ffffff', css: '--color-surface-elevated', figma: 'color/surface-elevated' },
    surfaceMuted: { value: '#f0f0f0', css: '--color-surface-muted', figma: 'color/surface-muted' },
    surfaceNav: { value: '#f7f7f7', css: '--color-surface-nav', figma: 'color/surface-nav' },
    primary: { value: '#3a77a2', css: '--color-primary', figma: 'color/primary' },
    primaryHover: { value: '#2f6285', css: '--color-primary-hover', figma: 'color/primary-hover' },
    accent: { value: '#8b5cf6', css: '--color-accent', figma: 'color/accent' },
    accentDark: { value: '#2c2c2c', css: '--color-accent-dark', figma: 'color/accent-dark' },
    success: { value: '#22c55e', css: '--color-success', figma: 'color/success' },
    warning: { value: '#f59e0b', css: '--color-warning', figma: 'color/warning' },
    danger: { value: '#ef4444', css: '--color-danger', figma: 'color/danger' },
    text: { value: '#000000', css: '--color-text', figma: 'color/text' },
    textMuted: { value: 'rgba(0,0,0,0.6)', css: '--color-text-muted', figma: 'color/text-muted' },
    textSubtle: { value: 'rgba(0,0,0,0.4)', css: '--color-text-subtle', figma: 'color/text-subtle' },
    textLegal: { value: 'rgba(44,44,44,0.6)', css: '--color-text-legal', figma: 'color/text-legal' },
    border: { value: '#ededed', css: '--color-border', figma: 'color/border' },
    borderSoft: { value: '#f6f6f6', css: '--color-border-soft', figma: 'color/border-soft' },
  },
  radius: {
    lg: { value: 12, tailwind: 'rounded-xl', figma: 'radius/lg' },
    xl: { value: 16, tailwind: 'rounded-2xl', figma: 'radius/xl' },
    hero: { value: 30, tailwind: 'rounded-[30px]', figma: 'radius/hero' },
    pill: { value: 25, tailwind: 'rounded-[25px]', figma: 'radius/pill' },
    full: { value: 9999, tailwind: 'rounded-full', figma: 'radius/full' },
  },
  spacing: {
    pageX: { value: 16, tailwind: 'px-4', figma: 'spacing/page-x' },
    sectionGap: { value: 24, tailwind: 'gap-6', figma: 'spacing/section-gap' },
    cardPadding: { value: 16, tailwind: 'p-4', figma: 'spacing/card-padding' },
    gridGap: { value: 12, tailwind: 'gap-3', figma: 'spacing/grid-gap' },
  },
  typography: {
    fontFamily: {
      value: "'Montserrat', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
      figma: 'font/family',
    },
    sizes: {
      xs: { value: 12, tailwind: 'text-xs', figma: 'font-size/xs' },
      sm: { value: 14, tailwind: 'text-sm', figma: 'font-size/sm' },
      base: { value: 16, tailwind: 'text-base', figma: 'font-size/base' },
      xl: { value: 20, tailwind: 'text-xl', figma: 'font-size/xl' },
      '2xl': { value: 24, tailwind: 'text-2xl', figma: 'font-size/2xl' },
    },
  },
  layout: {
    mobileMaxWidth: { value: 448, tailwind: 'max-w-md', figma: 'layout/mobile-max-width' },
    touchTarget: { value: 44, tailwind: 'min-h-[44px]', figma: 'layout/touch-target' },
  },
} as const

/** Components the Figma design system should mirror (dependency order: atoms → molecules → screens). */
export const askaldComponentInventory = {
  atoms: ['Button', 'Badge', 'Avatar', 'Input', 'Textarea', 'IconButton', 'Card'],
  molecules: ['PageHeader', 'EmptyState', 'Fab', 'Sheet', 'ModularPanel', 'ModularWindow', 'ItemFormField', 'QuantityStepper'],
  widgets: ['ProfileHeader', 'SearchBar', 'WarehouseHeroCard', 'StatsGrid', 'WarehouseStructurePanel', 'BottomTabBar', 'AddItemModularWindow', 'WarehouseEditModularWindow', 'ItemPhotoField'],
  screens: ['LoginPage', 'LoginPage2', 'HomePage', 'WarehouseDetailPage', 'ContainerDetailPage', 'ItemEditPage', 'WarehouseCreatePage'],
} as const
