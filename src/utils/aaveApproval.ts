// Pure decision logic for whether an ERC-20 approval transaction is needed
// before an Aave `supply` call. Kept separate from the hook that reads
// allowance and sends transactions so it can be unit tested directly.
export function needsApproval(allowance: bigint | undefined, amount: bigint): boolean {
  if (allowance === undefined) return true
  return allowance < amount
}
