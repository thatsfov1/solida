import { stablecoinChainId } from './tokens'

// Etherscan V2 unifies all networks behind one host, selected via `chainid`.
// https://docs.etherscan.io/etherscan-v2/api-endpoints/accounts
export const etherscanApiBaseUrl = 'https://api.etherscan.io/v2/api'
export const etherscanApiKey: string | undefined = import.meta.env?.VITE_ETHERSCAN_API_KEY

export const historyChainId = stablecoinChainId

// Optional: no official Aave subgraph is hosted for Sepolia. When unset, the
// Aave history layer reports itself as unavailable instead of guessing an
// endpoint. Point this at a self-deployed subgraph (see aaveSubgraph.ts) to
// enable it.
export const aaveSubgraphUrl: string | undefined = import.meta.env?.VITE_AAVE_SUBGRAPH_URL

export const historyPageSize = 25
