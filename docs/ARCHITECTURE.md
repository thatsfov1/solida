# Architecture

Solida is a **frontend-only** React SPA. There is no backend, no database, and no
server-side component of any kind — every read and write goes directly from the
user's browser to either Sepolia (via their wallet) or a small set of read-only
public APIs. See [README.md](../README.md) for setup and [SECURITY.md](./SECURITY.md)
for the implications of that design.

## 1. System overview

```mermaid
flowchart LR
  User(["User"]) --> Browser

  subgraph Browser["Browser — React SPA (Vite)"]
    UI["Pages & components<br/>Wallet, Transfer, Staking, History, Dashboard"]
    Hooks["Hooks<br/>useStablecoinBalances, useAaveReserveData,<br/>useAaveHistory, useTransferHistory,<br/>useUsernameRegistry, useDashboardData"]
    Wagmi["wagmi + viem"]
    RQ["TanStack Query"]
    Apollo["Apollo Client"]
    UI --> Hooks
    Hooks --> Wagmi
    Hooks --> RQ
    Hooks --> Apollo
  end

  Wallet["Browser wallet<br/>MetaMask / WalletConnect"]
  Sepolia[("Sepolia network")]
  ERC20["ERC-20 stablecoins<br/>USDC / USDT / DAI (Aave Sepolia testnet tokens)"]
  AavePool["Aave v3 Pool + aTokens"]
  Registry["UsernameRegistry.sol"]
  Etherscan[["Etherscan V2 API"]]
  Subgraph[["Aave Subgraph<br/>optional, self-hosted — see below"]]

  Wagmi <--> Wallet
  Wallet <--> Sepolia
  Sepolia --- ERC20
  Sepolia --- AavePool
  Sepolia --- Registry
  RQ --> Etherscan
  Apollo -.-> Subgraph
```

Every on-chain write (transfer, supply, withdraw, register/change/release username)
is signed by the user's own wallet — the app never holds a key and never submits a
transaction on the user's behalf. Every on-chain read (balances, aToken balances,
`resolveUsername`/`getUsername`) goes through `wagmi`'s public RPC client, not
through the connected wallet.

Two off-chain, read-only data sources are used purely to make history browsable —
neither is required for balances, transfers, or Aave supply/withdraw to work:

- **Etherscan V2 API** — ERC-20 transfer history (`services/etherscan.ts`).
- **Aave Subgraph (optional)** — Aave supply/withdraw history, via Apollo Client
  (`services/aaveSubgraph.ts`). No official Aave-hosted subgraph exists for
  Sepolia; see [README.md § External dependencies](../README.md#external-dependencies)
  for what happens when it's unconfigured.

## 2. Username → transfer flow

`@username` resolution never touches an off-chain API — it is always a direct,
public `eth_call` to the deployed `UsernameRegistry` contract on Sepolia, gated
behind format validation (`utils/usernameInput.ts`) so an obviously invalid or
unresolved name is never silently sent anywhere.

```mermaid
sequenceDiagram
  actor U as User
  participant TF as TransferForm
  participant UR as useUsernameResolution
  participant Reg as UsernameRegistry (Sepolia)
  participant ERC as ERC-20 token contract

  U->>TF: Enter "@alice" as recipient
  TF->>UR: parseRecipientInput("@alice")
  UR->>Reg: resolveUsername("alice")  [read-only eth_call]
  Reg-->>UR: owner address, or the zero address if unregistered
  UR-->>TF: resolvedAddress, or not_found
  TF-->>U: Show the resolved checksum address<br/>and an "@username → resolved" badge
  U->>TF: Confirm amount, click Send
  TF->>ERC: transfer(resolvedAddress, amount)
  ERC-->>U: Wallet confirmation prompt
  U->>ERC: Approve in wallet
  ERC-->>TF: Transaction hash
  TF-->>U: Pending → Success, with a Sepolia Etherscan link
```

The resolved address is always shown before the transfer is submitted, and the
transfer only ever fires from the same explicit "Send" action a direct-address
transfer would use — resolving a username never auto-submits anything.

The **Send** button is disabled while the `@username` is still resolving and
while a non-empty recipient or amount fails validation (`utils/submitGuard.ts`,
`isTransferSubmitDisabled`). An untouched form stays clickable on purpose, so
clicking Send shows the "required" messages. `handleSubmit` re-checks the same
conditions before calling `transfer`, as a second line of defence.

## 3. Aave supply / withdraw flow

```mermaid
sequenceDiagram
  actor U as User
  participant SW as AaveSupplyWithdrawForm
  participant Hook as useAaveSupply / useAaveWithdraw
  participant ERC as ERC-20 token
  participant Pool as Aave v3 Pool

  U->>SW: Choose Supply or Withdraw, enter amount
  alt Supply and current allowance < amount
    SW->>Hook: supply(...)
    Hook->>ERC: approve(pool, amount)
    ERC-->>Hook: Approval confirmed
    Hook->>Pool: supply(asset, amount, onBehalfOf, 0)
  else Withdraw
    SW->>Hook: withdraw(...)
    Hook->>Pool: withdraw(asset, amount, to)
  end
  Pool-->>Hook: Transaction confirmed
  Hook-->>SW: onConfirmed()
  SW->>SW: Refetch wallet + aToken balances<br/>(and Dashboard net principal / yield)
```

When the user ticks "Withdraw all", `useAaveWithdraw` is called with viem's
`maxUint256`, matching Aave's own documented convention — this avoids a
stale-amount race against interest that accrues between reading the aToken
balance and the transaction confirming. A partial withdrawal passes the
validated amount instead.

Before each supply, approve or withdraw write, the hook estimates gas through the
public RPC client and passes it explicitly (estimate × 1.2), so a wallet cannot
substitute its own oversized fallback limit. If the estimate fails (the call
would revert) or the public client is unavailable ("Network client unavailable.
Try again."), the hook goes to its `error` state and **no transaction is sent**.
The supply/withdraw button uses `isAaveSubmitDisabled` (`utils/submitGuard.ts`):
disabled while busy or while a non-empty amount is invalid, and for "Withdraw
all" only enabled when the aToken balance is above zero.

All write hooks (transfer, Aave supply/withdraw, username registry) turn errors
into user-facing text through the single `utils/describeContractError.ts`
(wallet rejection, Aave revert codes, UsernameRegistry custom errors decoded via
the registry ABI, generic revert, fallback). Subgraph HTTP failures go through
`utils/describeSubgraphError.ts`, which shows the reason from the response body
instead of a bare status code. Unexpected rendering exceptions are caught by the
router's `errorElement` (`pages/RouteErrorPage.tsx`).

## 4. Key modules

| Layer | Files | Responsibility |
| --- | --- | --- |
| Config | `src/config/*.ts` | Chain IDs, contract addresses, ABIs, explorer URLs — the single source of truth every hook/component reads from. No component hardcodes an address. |
| Hooks (data) | `src/hooks/use*.ts` | Wraps `wagmi`/`Apollo`/`TanStack Query` reads and writes; owns loading/error/stale-request state per source. |
| Utils (pure) | `src/utils/*.ts` | Framework-free calculation and validation logic — recipient parsing, amount validation, submit-button gating, error-message mapping, net-principal/yield math, transaction-phase derivation. This is the layer covered by `test/*.ts`. |
| Components/Pages | `src/components/**`, `src/pages/**` | Presentation and user flow only; delegate all data-fetching and calculation to hooks/utils above. |
| Contracts | `contracts/UsernameRegistry.sol` | The only custom on-chain code in this project. See its NatSpec for the full design rationale. |

Splitting fetching (hooks) from calculation (utils) from presentation
(components) is what makes the Aave principal/yield math and the username/
recipient-resolution logic independently unit-testable without mocking wagmi —
see `test/aavePosition.ts`, `test/dashboardAggregate.ts`, and
`test/recipientResolution.ts`.
