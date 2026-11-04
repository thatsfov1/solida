// Pure decision logic for whether an ERC-20 approval transaction is needed
// before an Aave `supply` call. Kept separate from the hook that reads
// allowance and sends transactions so it can be unit tested directly.
export function needsApproval(allowance: bigint | undefined, amount: bigint): boolean {
  if (allowance === undefined) return true
  return allowance < amount
}

// Whether an approve receipt should trigger an allowance refresh: only for a
// confirmed approve transaction we haven't already reported. This is
// deliberately independent of the follow-up supply call, which may still
// fail (e.g. supply cap reached) after the allowance has already been
// raised on-chain.
export function isNewApprovalConfirmation(
  approveTxHash: string | undefined,
  approveReceiptStatus: 'pending' | 'success' | 'error',
  lastNotifiedHash: string | undefined,
): boolean {
  return approveTxHash !== undefined && approveReceiptStatus === 'success' && approveTxHash !== lastNotifiedHash
}
