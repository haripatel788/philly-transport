/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SEPTA_API_BASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
