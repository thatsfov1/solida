// Shared "is the connected wallet on the wrong network for this feature"
// check, used by every balance/history/transfer hook and gated component.
// Deliberately false while disconnected: an unconnected wallet has no
// meaningful chain to be "wrong" on, and every call site already renders its
// own "connect your wallet" state first.
export function isWrongNetwork(
  isConnected: boolean,
  chainId: number | undefined,
  requiredChainId: number,
): boolean {
  return isConnected && chainId !== requiredChainId
}
