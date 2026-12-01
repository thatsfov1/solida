import { getAddress, isAddress, isAddressEqual, parseUnits, zeroAddress, type Address } from 'viem'

export type RecipientValidationResult =
  | { valid: true; address: Address }
  | { valid: false; error: string }

export type AmountValidationResult = { valid: true; amount: bigint } | { valid: false; error: string }

// Digits only, with at most one decimal point (e.g. "5", ".5", "5.25"). No
// sign, no exponent notation - those are never valid on-chain amounts here.
const DECIMAL_AMOUNT_PATTERN = /^\d*\.?\d*$/

export function validateRecipient(
  input: string,
  connectedAddress: Address | undefined,
): RecipientValidationResult {
  const trimmed = input.trim()

  if (!trimmed) {
    return { valid: false, error: 'Recipient address is required.' }
  }

  if (!isAddress(trimmed, { strict: false })) {
    return { valid: false, error: 'Enter a valid EVM address.' }
  }

  const address = getAddress(trimmed)

  if (isAddressEqual(address, zeroAddress)) {
    return { valid: false, error: 'Cannot send to the zero address.' }
  }

  if (connectedAddress && isAddressEqual(address, connectedAddress)) {
    return { valid: false, error: 'Cannot send to your own address.' }
  }

  return { valid: true, address }
}

export function validateAmount(
  input: string,
  decimals: number,
  balance: bigint | undefined,
  tokenSymbol: string,
): AmountValidationResult {
  const trimmed = input.trim()

  if (!trimmed) {
    return { valid: false, error: 'Amount is required.' }
  }

  if (!DECIMAL_AMOUNT_PATTERN.test(trimmed) || !/\d/.test(trimmed)) {
    return { valid: false, error: 'Enter a valid decimal amount.' }
  }

  const fraction = trimmed.split('.')[1] ?? ''
  if (fraction.length > decimals) {
    return { valid: false, error: `${tokenSymbol} supports at most ${decimals} decimal places.` }
  }

  let amount: bigint
  try {
    amount = parseUnits(trimmed, decimals)
  } catch {
    return { valid: false, error: 'Enter a valid decimal amount.' }
  }

  if (amount <= 0n) {
    return { valid: false, error: 'Enter an amount greater than zero.' }
  }

  if (balance !== undefined && amount > balance) {
    return { valid: false, error: `Amount exceeds your ${tokenSymbol} balance.` }
  }

  return { valid: true, amount }
}
