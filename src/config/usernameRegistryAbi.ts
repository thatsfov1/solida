// Minimal UsernameRegistry interface: only what the frontend needs.
// Matches contracts/UsernameRegistry.sol.
export const usernameRegistryAbi = [
  {
    type: 'function',
    name: 'register',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'username', type: 'string' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'changeUsername',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'newUsername', type: 'string' }],
    outputs: [],
  },
  {
    type: 'function',
    name: 'releaseUsername',
    stateMutability: 'nonpayable',
    inputs: [],
    outputs: [],
  },
  {
    type: 'function',
    name: 'resolveUsername',
    stateMutability: 'view',
    inputs: [{ name: 'username', type: 'string' }],
    outputs: [{ name: 'account', type: 'address' }],
  },
  {
    type: 'function',
    name: 'getUsername',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: 'username', type: 'string' }],
  },
  {
    type: 'error',
    name: 'UsernameInvalidLength',
    inputs: [{ name: 'length', type: 'uint256' }],
  },
  {
    type: 'error',
    name: 'UsernameInvalidCharacter',
    inputs: [
      { name: 'invalidCharacter', type: 'bytes1' },
      { name: 'index', type: 'uint256' },
    ],
  },
  {
    type: 'error',
    name: 'UsernameAlreadyTaken',
    inputs: [{ name: 'username', type: 'string' }],
  },
  {
    type: 'error',
    name: 'AccountAlreadyHasUsername',
    inputs: [
      { name: 'account', type: 'address' },
      { name: 'existingUsername', type: 'string' },
    ],
  },
  {
    type: 'error',
    name: 'AccountHasNoUsername',
    inputs: [{ name: 'account', type: 'address' }],
  },
] as const
