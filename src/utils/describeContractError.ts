import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from 'viem'
import { MAX_USERNAME_LENGTH, MIN_USERNAME_LENGTH } from './usernameInput'

// Aave V3's Pool contract reverts with plain numeric-string reason codes
// (see aave-v3-core/contracts/protocol/libraries/helpers/Errors.sol) rather
// than human-readable messages, so a raw revert otherwise surfaces as an
// unhelpful "Transaction reverted: 51". Only the codes reachable from this
// app's supply/withdraw/approve flows (ValidationLogic.validateSupply /
// validateWithdraw) are mapped - verified against that file directly, not
// guessed. Anything else still falls back to showing the raw code, so
// nothing is silently misrepresented.
const AAVE_ERROR_MESSAGES: Readonly<Record<string, string>> = {
  '26': 'Aave: enter an amount greater than zero.',
  '27': 'Aave: this reserve is currently inactive.',
  '28': 'Aave: this reserve is currently frozen - deposits are paused.',
  '29': 'Aave: this reserve is currently paused.',
  '32': "Aave: amount exceeds this reserve's available balance.",
  '51': "Aave: this reserve's supply cap has been reached. Try a smaller amount.",
}

export function describeAaveErrorCode(code: string): string | undefined {
  return AAVE_ERROR_MESSAGES[code]
}

// UsernameRegistry reverts with custom errors (contracts/UsernameRegistry.sol),
// which viem decodes into `data.errorName` because the registry ABI carries the
// error definitions. They have no revert reason string, so without this mapping
// they would surface as the generic "Transaction reverted by the contract.".
const USERNAME_REGISTRY_ERROR_MESSAGES: Readonly<Record<string, string>> = {
  UsernameInvalidLength: `Username: use ${MIN_USERNAME_LENGTH}-${MAX_USERNAME_LENGTH} characters.`,
  UsernameInvalidCharacter: 'Username: use only lowercase letters, digits, or underscores.',
  UsernameAlreadyTaken: 'Username: this username is already taken. Try another one.',
  AccountAlreadyHasUsername:
    'Username: this account already has a username. Use change instead of register.',
  AccountHasNoUsername: 'Username: this account has no username yet. Register one first.',
}

export function describeContractError(error: unknown): string {
  if (error instanceof BaseError) {
    const rejection = error.walk((e) => e instanceof UserRejectedRequestError)
    if (rejection) {
      return 'Transaction rejected in wallet.'
    }

    const revert = error.walk((e) => e instanceof ContractFunctionRevertedError)
    if (revert instanceof ContractFunctionRevertedError) {
      const errorName = revert.data?.errorName
      const registryMessage = errorName ? USERNAME_REGISTRY_ERROR_MESSAGES[errorName] : undefined
      if (registryMessage) return registryMessage

      const aaveMessage = revert.reason ? describeAaveErrorCode(revert.reason) : undefined
      if (aaveMessage) return aaveMessage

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

