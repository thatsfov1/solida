# Solida

[![CI](https://github.com/thatsfov1/dyplom-web3/actions/workflows/ci.yml/badge.svg)](https://github.com/thatsfov1/dyplom-web3/actions/workflows/ci.yml)

A **frontend-only, Sepolia testnet prototype** of a stablecoin wallet dApp, built
for an engineering thesis. It demonstrates: wallet connection, ERC-20 stablecoin
transfers (by address or by a custom on-chain `@username`), Aave v3 supply/
withdraw, transaction history, and a combined position/yield dashboard —
end to end, with no backend.

> **This is a testnet prototype, not a production application.** No security
> audit has been performed. See [Known limitations](#known-limitations) and
> [docs/SECURITY.md](./docs/SECURITY.md) before assuming anything here is safe
> to reuse against real funds.

## Contents

- [Purpose and scope](#purpose-and-scope)
- [Architecture overview](#architecture-overview)
- [Frontend-only design](#frontend-only-design-and-its-implications)
- [Quick start (Sepolia demo setup)](#quick-start-sepolia-demo-setup)
- [Environment variables](#environment-variables)
- [Wallet and test-token setup](#wallet-and-test-token-setup)
- [Deploying UsernameRegistry to Sepolia](#deploying-usernameregistry-to-sepolia)
- [Supported user flows](#supported-user-flows)
- [External dependencies](#external-dependencies)
- [Known limitations](#known-limitations)
- [Security considerations](#security-considerations)
- [Continuous integration](#continuous-integration)
- [Commands](#commands)
- [Project layout](#project-layout)

## Purpose and scope

Solida exists to show that a non-trivial DeFi-adjacent flow — balances,
transfers, an application-specific naming layer, Aave lending, and a
correctness-conscious yield estimate — can be built entirely client-side
against public infrastructure, with the trust boundary kept honest about what
it can and can't verify. It is scoped to Sepolia only and to three stablecoins
(USDC, USDT, DAI) already present in the Aave v3 Sepolia testnet market.

It is **not**: a production wallet, a mainnet-ready product, an audited
contract, or an ENS-equivalent naming system.

## Architecture overview

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for the full system diagram,
the `@username` transfer sequence, the Aave supply/withdraw sequence, and a
module-by-module breakdown. In short:

```
Browser (React SPA) → wallet (MetaMask/WalletConnect) → Sepolia
                     → Etherscan V2 API (transfer history)
                     → Aave Subgraph, optional (Aave history)
```

Every write is signed by the user's own wallet; every read goes through a
public RPC client. The app never holds a key and never has a server-side
component to compromise.

## Frontend-only design and its implications

There is no backend, no database, and no server-side session of any kind —
by design, per this project's constraints:

- **All state is on-chain or in the browser's memory for the current session.**
  Nothing is persisted server-side; closing the tab loses nothing that isn't
  also recoverable from the chain itself (balances, registered username,
  history) by reconnecting the same wallet.
- **Every `VITE_*` environment variable is bundled into the client-side
  JavaScript and is visible to anyone who opens the app.** None of them are
  secrets, and none should ever be treated as one — see
  [Environment variables](#environment-variables).
- **There is no server to rate-limit, cache, or proxy third-party APIs.** The
  browser calls Etherscan and the Aave Subgraph directly, so their own rate
  limits and availability apply directly to the user's session.
- **There is no way to hide or gate functionality server-side.** Anything the
  UI doesn't show (e.g. another wallet's private data) simply doesn't exist on
  a public chain to hide in the first place — this app was never a
  confidentiality boundary.

## Quick start (Sepolia demo setup)

```shell
git clone <this repo>
cd solida
nvm use              # Node.js >= 22.12 (see .nvmrc)
npm install
cp .env.example .env   # fill in the required values, see below
npm run dev
```

Open the printed local URL, connect a wallet, and switch it to Sepolia. For a
full guided walkthrough, see [docs/DEMO.md](./docs/DEMO.md).

## Environment variables

Copy `.env.example` to `.env` and fill in real values — **never commit `.env`**.
Full detail and rationale live as comments in `.env.example`; summary:

| Variable | Required? | Purpose |
| --- | --- | --- |
| `VITE_WALLETCONNECT_PROJECT_ID` | Yes | WalletConnect Cloud project id; the app throws at startup without it. |
| `VITE_ETHERSCAN_API_KEY` | Optional | Enables ERC-20 transfer history via Etherscan V2. Without it, that section shows a setup message instead of fetching. |
| `VITE_AAVE_SUBGRAPH_URL` | Optional | Aave supply/withdraw history and dashboard yield. No official Aave-hosted Sepolia subgraph exists — see [External dependencies](#external-dependencies). Without it, history/yield report themselves unavailable; live balances are unaffected. |
| `VITE_USERNAME_REGISTRY_ADDRESS` | Optional | Deployed `UsernameRegistry` address on Sepolia. Without it (or if malformed), `@username` registration/resolution reports itself unavailable. |
| `SEPOLIA_RPC_URL` | Only for deploying `UsernameRegistry` | Hardhat Configuration Variable — **not** read by Vite, never bundled into the frontend. |
| `SEPOLIA_PRIVATE_KEY` | Only for deploying `UsernameRegistry` | Same as above. Testnet-only key; never reuse one holding real funds. Prefer `npx hardhat keystore set` over a plaintext value. |

**None of the `VITE_*` values are secrets** — they are inlined into the
client-side bundle by Vite and are visible to anyone who opens the app. Do not
rely on the `VITE_` prefix, or on anything in this repo, to protect a key that
actually needs protecting.

## Wallet and test-token setup

1. Install a browser wallet extension (or use a WalletConnect-compatible
   mobile wallet) and create/import a testnet-only account.
2. Add or select the Sepolia network in the wallet.
3. Fund it with Sepolia ETH from any public faucet (search "Sepolia ETH
   faucet"; several RPC providers run one for free).
4. Obtain the app's supported test stablecoins — USDC, USDT, and DAI on the
   Aave v3 Sepolia testnet market (see `src/config/tokens.ts` for the exact
   addresses and provenance). The official Aave testnet app exposes a
   built-in faucet for its Sepolia market tokens; a block explorer's "write
   contract" tab against the token address also works if it exposes a public
   mint/faucet function.

See [docs/DEMO.md](./docs/DEMO.md) for the full repeatable walkthrough.

## Deploying UsernameRegistry to Sepolia

`UsernameRegistry` (`contracts/UsernameRegistry.sol`) is an application-specific,
on-chain username registry used by the frontend to resolve a short nickname
(e.g. `alice`) to an address before an ERC-20 transfer. It is **testnet-only,
unaudited, and has no owner or upgrade path** — see the contract's NatSpec for
the full design rationale. Do not deploy it to mainnet.

Deployment needs two Configuration Variables, both already referenced in
`hardhat.config.ts`:

- `SEPOLIA_RPC_URL` — an HTTPS RPC endpoint for Sepolia (e.g. from Infura,
  Alchemy, or another provider).
- `SEPOLIA_PRIVATE_KEY` — the private key of a funded Sepolia account that will
  pay for deployment gas.

Set both the same way — either via `hardhat-keystore`:

```shell
npx hardhat keystore set SEPOLIA_RPC_URL
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

or as plain environment variables exported in your shell before running
Hardhat (Hardhat does not read a `.env` file automatically; see
`.env.example` for the variable names and more detail). Never commit a real
`.env` file or a private key to the repository.

To try the deployment locally first (no real funds, state discarded after):

```shell
npx hardhat ignition deploy ignition/modules/UsernameRegistry.ts
```

To deploy to Sepolia:

```shell
npx hardhat ignition deploy --network sepolia ignition/modules/UsernameRegistry.ts
```

On success, Hardhat Ignition prints the deployed address, e.g.:

```
Deployed Addresses

UsernameRegistryModule#UsernameRegistry - 0xYourDeployedAddress
```

Set that address as `VITE_USERNAME_REGISTRY_ADDRESS` in `.env` and restart the
dev server. View the contract on Sepolia Etherscan at
`https://sepolia.etherscan.io/address/0xYourDeployedAddress`.

Re-running the same deploy command is safe: Hardhat Ignition tracks completed
deployments per network and will not redeploy `UsernameRegistry` unless its
journal is reset.

## Supported user flows

| Flow | Where | Notes |
| --- | --- | --- |
| Connect wallet | Navbar (any page) | WalletConnect/injected wallet via `wagmi`; every page independently gates on connection + correct network. |
| View balances | **Wallet** page | Live stablecoin balances via direct `balanceOf` reads — no indexer involved. |
| Register / change / release `@username` | **Wallet** page → Username section | Client-side format check mirrors the contract's on-chain rule exactly; release requires an explicit confirmation step. |
| Transfer by address or `@username` | **Transfer** page | `@name` is resolved on-chain and the resolved checksum address is always shown before sending. **Send** is disabled while a `@name` is resolving or while a non-empty recipient/amount fails validation (invalid address, zero or own address, unregistered name, amount that is zero, too precise or above the balance); an untouched form stays clickable so the "required" messages appear. |
| Supply to Aave | **Staking** page | Approves the Aave Pool first if the current allowance is insufficient, then supplies. The button is disabled while a non-empty amount is invalid (checked against the wallet balance). Gas is estimated through the public RPC client first; if that client is unavailable the app shows "Network client unavailable. Try again." and sends nothing. |
| Withdraw from Aave | **Staking** page | Supports a partial amount (checked against the aToken balance) or "withdraw all" (uses `maxUint256`, Aave's own convention, to avoid a stale-amount race against accruing interest). "Withdraw all" is only enabled while the aToken balance is above zero. Same gas-estimation rule as supply. |
| View history | **History** page | Combines Etherscan transfer history and (if configured) Aave subgraph history; each source's failure/loading state is independent. |
| View dashboard | **Dashboard** page | Wallet + Aave balances, net principal, and an explicitly-labeled *estimated* yield — see [Known limitations](#known-limitations). |

## External dependencies

| Dependency | Used for | Sepolia-specific notes |
| --- | --- | --- |
| **Etherscan V2 API** | ERC-20 transfer history | Requires a free API key (`VITE_ETHERSCAN_API_KEY`). Subject to Etherscan's own rate limits; the app distinguishes "not configured" from "rate limited" in its UI. |
| **Aave v3 (Sepolia market)** | Stablecoin supply/withdraw, aToken balances | Pool and aToken addresses are hardcoded in `src/config/aave.ts` (the Pool address is also in the subgraph's `subgraph.yaml` and `networks.json`, and the three must match), verified against the [Aave address book](https://github.com/bgd-labs/aave-address-book) and cross-checked on-chain. Only reserves with a verified aToken address are exposed as Aave-enabled — a mismatch is treated as unavailable, never guessed. |
| **The Graph / Aave Subgraph** | Aave supply/withdraw history, feeding net-principal and yield calculations | **No official Aave-hosted subgraph exists for Sepolia.** `VITE_AAVE_SUBGRAPH_URL` is unset by default, and the app correctly reports Aave history and dashboard yield as unavailable in that state — it never invents an endpoint. To enable it, self-deploy a compatible subgraph (Aave's `protocol-subgraphs` repo ships the schema to do so via The Graph Studio) and set the URL. For a local graph-node, `solida-aave-history-subgraph/docker-compose.yml` is configured for the `sepolia` network; start it with `SEPOLIA_RPC_URL=<your Sepolia RPC URL> docker compose up` (the URL is never stored in the repo). The query has no per-reserve filter and is capped at `aaveHistoryLimit` (100) events per side; if that cap is hit, principal/yield are marked "possibly truncated" and reported unavailable rather than risk an undercount. |

## Known limitations

- **Testnet-only, unaudited.** Every contract and every flow here targets
  Sepolia specifically and has not been security-audited. See
  [docs/SECURITY.md](./docs/SECURITY.md).
- **`@username`s are application-specific, not ENS.** They resolve only within
  this app's own `UsernameRegistry` contract and are not portable to any other
  application, wallet, or chain, and are not a general-purpose naming
  standard.
- **Aave yield is an estimate, marked unavailable when it can't be verified.**
  `estimatedYield = current aToken balance − net principal from verified
  supply/withdraw events`. This is wrong if: no compatible subgraph is
  configured; the subgraph query failed or is still loading; the user's
  combined Aave activity exceeds the indexed event limit; or an aToken was
  ever transferred into/out of the wallet outside of supply/withdraw (a plain
  ERC-20 transfer of the aToken itself). In every one of those cases the app
  shows "unavailable" with a stated reason rather than a guessed number.
  Dashboard headline totals ("nominal" wallet/supplied/yield figures) further
  assume each stablecoin holds its $1 peg exactly — there is no live price
  feed in this app, so these are nominal sums, not market valuations.
- **No persistence beyond the chain.** Nothing is cached or stored outside of
  React/query state for the current session; a page refresh re-fetches
  everything from scratch.
- **Single-network, single-market scope.** Only Sepolia and only the three
  configured stablecoins on Aave's Sepolia market are supported; adding a
  token or chain requires updating `src/config/*.ts`.

## Security considerations

See [docs/SECURITY.md](./docs/SECURITY.md) for the full threat/mitigation
table (wrong network, confusing recipients, zero/self-transfer, insufficient
balance, wallet rejection, indexer outages, exposed frontend keys,
unverified-deployment risk) and additional notes on `UsernameRegistry`'s lack
of an admin/upgrade path and on deployment-key handling.

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every push and pull request
to `main`. The `app` job uses Node.js 22 and `npm ci`, then runs `npm run lint`,
`npm run typecheck`, `npm test` (Solidity and TypeScript tests) and
`npm run build`. It sets a placeholder `VITE_WALLETCONNECT_PROJECT_ID`; no real
keys or secrets are used. The `subgraph` job installs `libpq5` and runs the
Matchstick tests (`yarn codegen` and `yarn test`) in
`solida-aave-history-subgraph/`. CI does not deploy anything.

## Commands

```shell
npm install              # install dependencies

npm run dev               # start the Vite dev server
npm run build              # production build (type-checks via Vite/tsc as part of the build)
npm run preview             # preview the production build locally

npm run lint               # oxlint
npm run typecheck            # tsc --noEmit against the frontend (src/)

npm run test                # all tests: Solidity (Foundry-style) + TypeScript (node:test)
npm run test:contracts        # Solidity tests only
npm run test:frontend          # TypeScript tests only

npm run compile              # compile contracts (hardhat build)
npx hardhat ignition deploy --network sepolia ignition/modules/UsernameRegistry.ts
                            # deploy UsernameRegistry to Sepolia — see the section above
```

## Project layout

```
src/
  app/            Composition root: providers (wagmi/Apollo/React Query), router with an error boundary
  pages/          One component per route
  components/     Presentation, grouped by feature (wallet, transfer, aave, dashboard, ...)
  hooks/          Data-fetching hooks (wagmi/Apollo/TanStack Query), one concern each
  utils/          Pure calculation/validation logic — the unit-tested layer
  config/         Chain IDs, contract addresses, ABIs — single source of truth
  services/       Thin HTTP/GraphQL clients for Etherscan and the Aave Subgraph
  types/          Shared cross-cutting types (e.g. HistoryTransaction)
contracts/        Solidity source (*.sol) and Foundry-style unit tests (*.t.sol)
test/             TypeScript tests (node:test) for both contracts and frontend logic
ignition/         Hardhat Ignition deployment modules
docs/             ARCHITECTURE.md, SECURITY.md, DEMO.md
```
