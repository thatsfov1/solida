import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from 'viem'

export function describeContractError(error: unknown): string {
  if (error instanceof BaseError) {
    const rejection = error.walk((e) => e instanceof UserRejectedRequestError)
    if (rejection) {
      return 'Transaction rejected in wallet.'
    }

    const revert = error.walk((e) => e instanceof ContractFunctionRevertedError)
    if (revert instanceof ContractFunctionRevertedError) {
      return revert.reason
        ? `Transaction reverted: ${revert.reason}`
        : 'Transaction reverted by the contract.'
    }

    return error.shortMessage || 'Transaction failed. Please try again.'
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Transaction failed. Please try again.'
}
