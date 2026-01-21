/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MAGIC_API_KEY: string;
  readonly VITE_RHINESTONE_API_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
