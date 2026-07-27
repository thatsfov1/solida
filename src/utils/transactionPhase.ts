// wagmi's useWriteContract().status.
export type WriteContractStatus = 'idle' | 'pending' | 'error' | 'success'
// wagmi's useWaitForTransactionReceipt().status.
export type ReceiptStatus = 'pending' | 'error' | 'success'

export type TransactionPhase = 'idle' | 'wallet_confirmation' | 'confirming' | 'success' | 'error'

// Shared state-machine for the "single writeContract call, then wait for its
// receipt" shape used by every one-transaction hook in this app (stablecoin
// transfer, Aave withdraw, username register/change/release). Kept as a pure
// function - independent of Aave's two-phase approve-then-supply flow, which
// composes this same shape per phase rather than reusing it directly - so
// each hook's status derivation is testable without mocking wagmi.
export function deriveTransactionPhase(
  writeStatus: WriteContractStatus,
  receiptStatus: ReceiptStatus,
): TransactionPhase {
  if (writeStatus === 'idle') return 'idle'
  if (writeStatus === 'pending') return 'wallet_confirmation'
  if (writeStatus === 'error') return 'error'
  // writeStatus === 'success': hash exists, now tracking confirmation.
  if (receiptStatus === 'error') return 'error'
  if (receiptStatus === 'success') return 'success'
  return 'confirming'
}
