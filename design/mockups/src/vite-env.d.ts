/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Git branch the mockups were built from (set by the Pages workflow). */
  readonly VITE_BRANCH?: string
  /** Full commit SHA the mockups were built from (set by the Pages workflow). */
  readonly VITE_COMMIT?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
