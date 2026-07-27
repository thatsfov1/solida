import { useEffect, useMemo, useRef, useState } from 'react'
import { zeroAddress, type Address, type Hash } from 'viem'
import { useReadContract, useWaitForTransactionReceipt, useWriteContract } from 'wagmi'
import { usernameRegistryAbi } from '../config/usernameRegistryAbi'
import { usernameRegistryAddress, usernameRegistryChainId } from '../config/usernameRegistry'
import { describeContractError } from '../utils/describeContractError'

export interface UseCurrentUsernameResult {
  isRegistryConfigured: boolean
  username: string | undefined
  isLoading: boolean
  refetch: () => void
}

// Reads the username currently owned by `address` via UsernameRegistry.getUsername.
// Returns undefined (not an empty string) when the account owns none, so callers
// can use a simple truthiness check to decide between "register" and "change" UI.
export function useCurrentUsername(address: Address | undefined): UseCurrentUsernameResult {
  const isRegistryConfigured = usernameRegistryAddress !== undefined
  const enabled = isRegistryConfigured && address !== undefined

  const { data, isLoading, isFetching, refetch } = useReadContract({
    address: usernameRegistryAddress ?? zeroAddress,
    abi: usernameRegistryAbi,
    functionName: 'getUsername',
    args: [address ?? zeroAddress],
    chainId: usernameRegistryChainId,
    query: { enabled },
  })

  const username = enabled && data && data.length > 0 ? data : undefined

  return {
    isRegistryConfigured,
    username,
    isLoading: enabled && (isLoading || isFetching),
    refetch,
  }
}

export type UsernameActionType = 'register' | 'change' | 'release'
export type UsernameActionStatus = 'idle' | 'wallet_confirmation' | 'pending' | 'success' | 'error'

export interface UseUsernameRegistryActionOptions {
  // Called once, when a submitted transaction is confirmed on-chain.
  onConfirmed?: () => void
}

export interface UseUsernameRegistryActionResult {
  status: UsernameActionStatus
  action: UsernameActionType | undefined
  errorMessage: string | undefined
  txHash: Hash | undefined
  register: (username: string) => void
  changeUsername: (newUsername: string) => void
  releaseUsername: () => void
  reset: () => void
}

// Drives register / changeUsername / releaseUsername. All three share one
// useWriteContract instance since only one can ever be in flight at a time;
// `action` records which of them that in-flight (or just-finished) call was,
// purely so the UI can render an accurate label ("Registering…" vs
// "Releasing…", etc).
export function useUsernameRegistryAction(
  options: UseUsernameRegistryActionOptions = {},
): UseUsernameRegistryActionResult {
  const { onConfirmed } = options
  const onConfirmedRef = useRef(onConfirmed)
  useEffect(() => {
    onConfirmedRef.current = onConfirmed
  })

  const [action, setAction] = useState<UsernameActionType | undefined>(undefined)

  const {
    writeContract,
    data: txHash,
    status: writeStatus,
    error: writeError,
    reset: resetWrite,
  } = useWriteContract()

  const { status: receiptStatus, error: receiptError } = useWaitForTransactionReceipt({
    hash: txHash,
    chainId: usernameRegistryChainId,
    query: { enabled: txHash !== undefined },
  })

  useEffect(() => {
    if (txHash !== undefined && receiptStatus === 'success') {
      onConfirmedRef.current?.()
    }
  }, [txHash, receiptStatus])

  const status: UsernameActionStatus = useMemo(() => {
    if (writeStatus === 'idle') return 'idle'
    if (writeStatus === 'pending') return 'wallet_confirmation'
    if (writeStatus === 'error') return 'error'
    // writeStatus === 'success': hash exists, now tracking confirmation.
    if (receiptStatus === 'error') return 'error'
    if (receiptStatus === 'success') return 'success'
    return 'pending'
  }, [writeStatus, receiptStatus])

  const errorMessage = useMemo(() => {
    if (writeStatus === 'error') return describeContractError(writeError)
    if (receiptStatus === 'error') return describeContractError(receiptError)
    return undefined
  }, [writeStatus, writeError, receiptStatus, receiptError])

  function register(username: string) {
    if (usernameRegistryAddress === undefined) return
    setAction('register')
    writeContract({
      address: usernameRegistryAddress,
      abi: usernameRegistryAbi,
      functionName: 'register',
      args: [username],
      chainId: usernameRegistryChainId,
    })
  }

  function changeUsername(newUsername: string) {
    if (usernameRegistryAddress === undefined) return
    setAction('change')
    writeContract({
      address: usernameRegistryAddress,
      abi: usernameRegistryAbi,
      functionName: 'changeUsername',
      args: [newUsername],
      chainId: usernameRegistryChainId,
    })
  }

  function releaseUsername() {
    if (usernameRegistryAddress === undefined) return
    setAction('release')
    writeContract({
      address: usernameRegistryAddress,
      abi: usernameRegistryAbi,
      functionName: 'releaseUsername',
      args: [],
      chainId: usernameRegistryChainId,
    })
  }

  function reset() {
    setAction(undefined)
    resetWrite()
  }

  return { status, action, errorMessage, txHash, register, changeUsername, releaseUsername, reset }
}
