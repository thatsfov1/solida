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

// Safe upper bound on supply/withdraw events fetched per side (`first` in
// AAVE_USER_HISTORY_QUERY). The subgraph has no reserve filter, so this caps
// total events across all of a user's reserves, newest first - if a user's
// combined activity meets this limit, older events for a low-activity
// reserve could be missing. Net-principal/yield calculations treat hitting
// this limit as "history may be truncated" and report themselves unavailable
// rather than risk an undercounted principal.
export const aaveHistoryLimit = 100
