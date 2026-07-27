import { isAddress, type Address } from 'viem'
import { stablecoinChainId } from './tokens'

export const usernameRegistryChainId = stablecoinChainId

// Set after deploying contracts/UsernameRegistry.sol - see
// ignition/modules/UsernameRegistry.ts and the README's "Deploying
// UsernameRegistry to Sepolia" section. Left unset (or set to something that
// isn't a well-formed address), username registration and @username
// resolution report themselves as unavailable instead of guessing or
// silently calling a bogus address.
const configuredAddress = import.meta.env?.VITE_USERNAME_REGISTRY_ADDRESS as string | undefined
const trimmedAddress = configuredAddress?.trim()

if (trimmedAddress && !isAddress(trimmedAddress)) {
  console.error(
    `Invalid VITE_USERNAME_REGISTRY_ADDRESS "${trimmedAddress}": not a well-formed EVM address. ` +
      'Username registration and @username resolution are disabled until this is fixed.',
  )
}

export const usernameRegistryAddress: Address | undefined =
  trimmedAddress && isAddress(trimmedAddress) ? trimmedAddress : undefined
