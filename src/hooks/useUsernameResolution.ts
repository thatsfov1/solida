import { useReadContract } from 'wagmi'
import { zeroAddress, type Address } from 'viem'
import { usernameRegistryAbi } from '../config/usernameRegistryAbi'
import { usernameRegistryAddress, usernameRegistryChainId } from '../config/usernameRegistry'
import { isValidUsernameFormat, parseRecipientInput } from '../utils/usernameInput'

export interface UseUsernameResolutionResult {
  isUsernameInput: boolean
  isRegistryConfigured: boolean
  normalizedUsername: string | undefined
  isValidFormat: boolean
  resolvedAddress: Address | undefined
  isResolving: boolean
  isNotFound: boolean
}

// Resolves an "@username"-style recipient input to an address via
// UsernameRegistry.resolveUsername. Plain address input is left untouched -
// this hook only does anything once the caller has identified the input as
// username-shaped (see parseRecipientInput).
export function useUsernameResolution(recipientInput: string): UseUsernameResolutionResult {
  const parsed = parseRecipientInput(recipientInput)
  const isUsernameInput = parsed.kind === 'username'
  const isRegistryConfigured = usernameRegistryAddress !== undefined
  const normalizedUsername = isUsernameInput ? parsed.username : undefined
  const isValidFormat = normalizedUsername !== undefined && isValidUsernameFormat(normalizedUsername)

  const shouldRead = isUsernameInput && isValidFormat && isRegistryConfigured

  const { data, isLoading, isFetching } = useReadContract({
    address: usernameRegistryAddress ?? zeroAddress,
    abi: usernameRegistryAbi,
    functionName: 'resolveUsername',
    args: [normalizedUsername ?? ''],
    chainId: usernameRegistryChainId,
    query: { enabled: shouldRead },
  })

  const resolvedAddress =
    shouldRead && data !== undefined && data !== zeroAddress ? data : undefined
  const isNotFound = shouldRead && data !== undefined && data === zeroAddress

  return {
    isUsernameInput,
    isRegistryConfigured,
    normalizedUsername,
    isValidFormat,
    resolvedAddress,
    isResolving: shouldRead && (isLoading || isFetching),
    isNotFound,
  }
}
