export function needsApproval(allowance: bigint | undefined, amount: bigint): boolean {
  if (allowance === undefined) return true
  return allowance < amount
}

export function isNewApprovalConfirmation(
  approveTxHash: string | undefined,
  approveReceiptStatus: 'pending' | 'success' | 'error',
  lastNotifiedHash: string | undefined,
): boolean {
  return approveTxHash !== undefined && approveReceiptStatus === 'success' && approveTxHash !== lastNotifiedHash
}
