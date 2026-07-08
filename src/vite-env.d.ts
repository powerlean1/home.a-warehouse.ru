/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_SOURCE: 'local' | 'api'
  readonly VITE_API_BASE_URL?: string
  readonly VITE_VK_CLIENT_ID?: string
  readonly VITE_VK_REDIRECT_URI?: string
  readonly VITE_YANDEX_CLIENT_ID?: string
  readonly VITE_YANDEX_REDIRECT_URI?: string
}
interface ImportMeta {
  readonly env: ImportMetaEnv
}
