# Sepolia Demo Checklist

A short, repeatable script for demonstrating Solida live on Sepolia — e.g. for a
thesis defense. Every step below is safe to repeat: none of it uses real funds.

Before starting, make sure the app is running (`npm run dev`) with `.env`
(copied from `.env.example`) configured per [README.md § Environment variables](../README.md#environment-variables),
and that `VITE_USERNAME_REGISTRY_ADDRESS` points at a deployed
`UsernameRegistry` (see [README.md § Deploying UsernameRegistry](../README.md#deploying-usernameregistry-to-sepolia)).

## Checklist

1. **Obtain test ETH.** Get Sepolia ETH into two separate wallets/addresses
   (you'll register a username on each, so a transfer has two distinct
   parties) from any public Sepolia faucet — search "Sepolia ETH faucet";
   several RPC providers (Alchemy, Infura, Google Cloud Web3) run one for free.
2. **Connect wallet and select Sepolia.** Open the app, click **Connect** in
   the navbar, and confirm the wallet is on Sepolia (chain id `11155111`). Any
   page shows an explicit "switch networks" message instead of stale/broken
   data if it isn't.
3. **Obtain/use supported test tokens.** The app's supported stablecoins
   (USDC, USDT, DAI — see `src/config/tokens.ts`) are the Aave v3 Sepolia
   testnet market's own tokens. Mint test balances using the official Aave
   testnet app's built-in faucet (switch its network selector to the Sepolia
   market) — a Sepolia block explorer's "write contract" tab against the
   token address also works if it exposes a public `mint`/`faucet` function.
4. **Register two usernames.** On the **Wallet** page's Username section,
   register e.g. `@alice` from wallet A and `@bob` from wallet B. Confirm each
   transaction, wait for confirmation, and note the Etherscan link shown.
5. **Transfer a test stablecoin using `@username`.** On the **Transfer** page
   (from wallet A), enter `@bob` as the recipient. Confirm the app resolves it
   to wallet B's checksum address (shown with an "`@username` resolved"
   badge) before sending, pick a small amount, and submit.
6. **Supply and withdraw a small amount through Aave.** On the **Staking**
   page, supply a small amount of one stablecoin (approve first if prompted),
   wait for confirmation, then withdraw it (or a portion) back.
7. **Show transaction history and dashboard data.** Open **History** to see
   both the transfer and the Aave supply/withdraw (if a subgraph is
   configured) in one list; open **Dashboard** to show wallet balances, aToken
   balances, net principal, and estimated yield (or its explicit "unavailable"
   state — see step-by-step note below).
8. **Open corresponding Sepolia explorer transaction links.** From History,
   the Dashboard timeline, or the success message after each action, click
   through to Sepolia Etherscan to show the transaction confirmed on-chain,
   independent of the app.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| "Connect your wallet" never goes away after clicking Connect | Wallet extension not installed, or WalletConnect modal blocked/closed | Install a wallet extension, or scan the WalletConnect QR with a mobile wallet; retry the Connect button |
| "Switch networks to continue" on every page | Wallet connected to a chain other than Sepolia | Switch the wallet's active network to Sepolia; the app never switches it automatically |
| Stablecoin balance shows `0` / transfer amount always exceeds balance | Wallet has no test tokens on Sepolia | Mint test tokens (see checklist step 3); confirm you're checking the *same* wallet/network the app is connected to |
| Register/Change username panel says "registry is not configured" | `VITE_USERNAME_REGISTRY_ADDRESS` is unset or not a well-formed address | Deploy `UsernameRegistry` (see README) and set the address in `.env`, then restart `npm run dev` |
| `@username` never resolves / shows "not registered" | Typo, or that wallet hasn't registered yet, or wrong network | Double-check spelling (no `@` needed for the on-chain value, but the input field does take the `@` form); confirm the target wallet registered on Sepolia specifically |
| Transfer history is empty or shows a setup message | `VITE_ETHERSCAN_API_KEY` is unset, or Etherscan is rate-limiting | Set a free Etherscan API key in `.env`; the panel's own message distinguishes "not configured" from "rate limited" |
| Aave staking history / dashboard yield always says "unavailable" | No `VITE_AAVE_SUBGRAPH_URL` is configured — expected out of the box, since no official Aave-hosted Sepolia subgraph exists | Either treat this as the expected default (wallet and aToken balances are still fully live and correct without it), or self-host a compatible subgraph and set the URL — see [README.md § External dependencies](../README.md#external-dependencies) |
| Dashboard yield says "history may be truncated" | The Aave subgraph returned the maximum indexed events (`aaveHistoryLimit`, currently 100) on one side | Expected for a very active demo wallet; not a bug. Use a fresh wallet for a clean demo if this comes up |
| Send / Supply / Withdraw button is greyed out | A recipient or amount is entered but invalid (bad address, own or zero address, unregistered `@name`, amount of zero, too many decimals, above the balance), a `@name` is still resolving, or "Withdraw all" is ticked with nothing supplied | Read the red message under the field and fix the value; an empty form keeps the button active so you can see the "required" messages |
| "Network client unavailable. Try again." on Supply/Withdraw | The app could not get its public RPC client, so it refuses to send without a gas estimate | Wait a moment and retry; if it persists, check the network/RPC and reload the page |
| A transaction stays "Confirm in wallet…" forever | The wallet prompt was dismissed/ignored, not explicitly rejected | Reopen the wallet extension; if truly stuck, refresh the page and resubmit |
