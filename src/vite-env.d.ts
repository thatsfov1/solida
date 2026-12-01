/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WALLETCONNECT_PROJECT_ID: string
  readonly VITE_ETHERSCAN_API_KEY?: string
  readonly VITE_AAVE_SUBGRAPH_URL?: string
  readonly VITE_USERNAME_REGISTRY_ADDRESS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
