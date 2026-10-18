# Security Considerations

Solida is a **testnet engineering-thesis prototype**. This document is an honest
account of its security posture, not a claim of production readiness.

**No security audit of any kind has been performed** on `UsernameRegistry.sol` or
on the frontend. Do not deploy this code to mainnet, and do not use it to hold or
move anything of real value.

## Threat / mitigation table

None of these risks are fully eliminated — each row describes a realistic
mitigation already implemented and the residual risk that remains regardless.

| Threat | Description | Mitigation in this app | Residual risk |
| --- | --- | --- | --- |
| Incorrect network | User's wallet is connected to a chain other than Sepolia | Every balance/transfer/Aave/username hook computes a shared `isWrongNetwork` guard (`utils/networkGuard.ts`) and every corresponding component/page renders an explicit "switch networks" state instead of attempting a read or write | User must still manually switch networks in their wallet; the app cannot force a switch |
| Invalid or visually confusing recipient | A malformed address, a mistyped `@username`, or a username that resolves to an unexpected owner | Address format is validated with viem's `isAddress`; `@username` inputs are resolved on-chain and the **resolved checksum address is always shown before sending**, with a visible badge indicating whether the recipient came from a raw address or a resolved username; the Send button is disabled while a `@username` is resolving or while a non-empty recipient is invalid (`utils/submitGuard.ts`) | The app cannot detect a *correctly resolved* but unintended recipient (e.g. the user trusted the wrong username) — the user is responsible for verifying the shown address, exactly as with any raw address |
| Zero-address / self-transfer | Sending to `0x000...000` or to the connected wallet's own address | `transferValidation.ts` rejects both, checked against the **final resolved** address (not the raw input) so a self-transfer discovered only after username resolution is still blocked | None known for the exact-match case; a *different* address that happens to be attacker-controlled but is not the zero address or the connected address is not detectable by this check |
| Insufficient balance | Submitting a transfer/supply larger than the wallet actually holds | `validateAmount` checks the requested amount against the live on-chain balance (the aToken balance for Aave withdrawals), using `bigint` throughout (no float rounding). The submit button is disabled while a non-empty amount is invalid, and `handleSubmit` re-checks before sending | A balance read that is stale by one block (race with an incoming/outgoing transfer in the same moment) could briefly under- or over-state the true balance; the wallet/RPC will still reject an over-spend on-chain |
| Wallet rejection | User cancels the signature/connection prompt | Detected via viem's `UserRejectedRequestError` and surfaced as a plain "Transaction rejected in wallet." message rather than a raw error payload; one shared mapper (`utils/describeContractError.ts`) is used by the transfer, Aave and username-registry hooks, and also translates known Aave revert codes and the UsernameRegistry custom errors | None — this is expected, user-initiated behavior, not a failure mode |
| API/indexer outage or stale data | Etherscan API down/rate-limited, or the Aave Subgraph unavailable/unconfigured/returning partial history | Each data source's loading/error state is isolated (a subgraph HTTP error shows the endpoint's own reason via `utils/describeSubgraphError.ts`) (`useTransferHistory`, `useAaveHistory`) so one failing never hides another's data or the live on-chain balances; Aave yield is explicitly marked **unavailable with a stated reason** rather than guessed whenever history can't be verified (unconfigured, erroring, loading, or possibly truncated at the fetch limit) | Live balance reads still depend on the configured RPC endpoint being reachable; if that RPC itself is down, the app has no fallback provider |
| Exposed frontend API keys | `VITE_*` environment variables (WalletConnect project ID, Etherscan API key, subgraph URL, registry address) are bundled into the client-side JavaScript and visible to anyone who opens the app | `.env.example` states explicitly that none of these are secrets and none should be treated as such; no secret-requiring key (e.g. a private RPC key with spend authority) is ever used client-side | An exposed Etherscan/WalletConnect key could be used by a third party against the *key owner's* rate limit/quota — it grants no access to funds or contracts |
| Unverified/production deployment risk | Someone reuses this code path (or the deployed `UsernameRegistry` address) believing it is production-grade | `UsernameRegistry.sol`'s NatSpec and every user-facing username surface state it is testnet-only, unaudited, application-specific, and not ENS; the README and this document repeat it | Documentation-level mitigation only — nothing in the code technically prevents someone from pointing a mainnet deployment at this contract's bytecode |

## Additional considerations

- **`UsernameRegistry` has no admin, owner, or upgrade path.** Every
  state-changing function is scoped to `msg.sender`; there is no privileged
  function of any kind and no way to recover a mis-registered username other
  than the owning wallet releasing it itself. This removes centralization risk
  but also removes any recovery mechanism.
- **Aave writes are never sent without a gas estimate.** `useAaveSupply` and
  `useAaveWithdraw` estimate gas through the public RPC client first. If that
  client is unavailable or the estimate fails, they show an error ("Network
  client unavailable. Try again." or the revert reason) and send nothing,
  instead of letting the wallet pick a gas limit on its own.
- **Usernames are not identity-verified.** Registration is first-come,
  first-served with no KYC, reputation, or squatting protection — `@alice` is
  whoever registered it first, which is exactly why the resolved address is
  always shown before a transfer, never sent from the raw name alone.
- **Deployment key handling.** `SEPOLIA_PRIVATE_KEY` (used only by Hardhat to
  deploy `UsernameRegistry`, never bundled into the frontend) should be a
  testnet-only key with no mainnet funds, ideally set via
  `npx hardhat keystore set` rather than a plaintext environment variable. See
  `.env.example`.
- **No content-security-policy / dependency-supply-chain hardening** has been
  added beyond what Vite/React ship with by default — this is a thesis
  prototype, not a hardened production build pipeline.
