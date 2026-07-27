# Sample Hardhat 3 Project (`node:test` and `viem`)

This project showcases a Hardhat 3 project using the native Node.js test runner (`node:test`) and the `viem` library for Ethereum interactions.

To learn more about Hardhat 3, please visit the [Getting Started guide](https://hardhat.org/docs/getting-started#getting-started-with-hardhat-3). To share your feedback, join our [Hardhat 3](https://hardhat.org/hardhat3-telegram-group) Telegram group or [open an issue](https://github.com/NomicFoundation/hardhat/issues/new) in our GitHub issue tracker.

## Project Overview

This example project includes:

- A simple Hardhat configuration file.
- Foundry-compatible Solidity unit tests.
- TypeScript integration tests using [`node:test`](nodejs.org/api/test.html), the new Node.js native test runner, and [`viem`](https://viem.sh/).
- Examples demonstrating how to connect to different types of networks, including locally simulating OP mainnet.

## Usage

### Running Tests

To run all the tests in the project, execute the following command:

```shell
npx hardhat test
```

You can also selectively run the Solidity or `node:test` tests:

```shell
npx hardhat test solidity
npx hardhat test nodejs
```

### Make a deployment to Sepolia

This project includes an example Ignition module to deploy the contract. You can deploy this module to a locally simulated chain or to Sepolia.

To run the deployment to a local chain:

```shell
npx hardhat ignition deploy ignition/modules/Counter.ts
```

To run the deployment to Sepolia, you need an account with funds to send the transaction. The provided Hardhat configuration includes a Configuration Variable called `SEPOLIA_PRIVATE_KEY`, which you can use to set the private key of the account you want to use.

You can set the `SEPOLIA_PRIVATE_KEY` variable using the `hardhat-keystore` plugin or by setting it as an environment variable.

To set the `SEPOLIA_PRIVATE_KEY` config variable using `hardhat-keystore`:

```shell
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

After setting the variable, you can run the deployment with the Sepolia network:

```shell
npx hardhat ignition deploy --network sepolia ignition/modules/Counter.ts
```

### Deploying UsernameRegistry to Sepolia

`UsernameRegistry` (`contracts/UsernameRegistry.sol`) is an application-specific, on-chain
username registry used by the frontend to resolve a short nickname (e.g. `alice`) to an address
before an ERC-20 transfer. It is **testnet-only, unaudited, and has no owner or upgrade path** -
see the contract's NatSpec for the full design rationale. Do not deploy it to mainnet.

Deployment needs two Configuration Variables, both already referenced in `hardhat.config.ts`:

- `SEPOLIA_RPC_URL` - an HTTPS RPC endpoint for Sepolia (e.g. from Infura, Alchemy, or another
  provider).
- `SEPOLIA_PRIVATE_KEY` - the private key of a funded Sepolia account that will pay for
  deployment gas.

Set both the same way as `SEPOLIA_PRIVATE_KEY` above - either via `hardhat-keystore`:

```shell
npx hardhat keystore set SEPOLIA_RPC_URL
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

or as plain environment variables exported in your shell before running Hardhat (Hardhat does
not read a `.env` file automatically; see `.env.example` for the variable names and more detail).
Never commit a real `.env` file or a private key to the repository.

To try the deployment locally first (no real funds, state is discarded afterwards):

```shell
npx hardhat ignition deploy ignition/modules/UsernameRegistry.ts
```

To deploy to Sepolia:

```shell
npx hardhat ignition deploy --network sepolia ignition/modules/UsernameRegistry.ts
```

On success, Hardhat Ignition prints the deployed address, e.g.:

```
Deployed Addresses

UsernameRegistryModule#UsernameRegistry - 0xYourDeployedAddress
```

View it on the Sepolia block explorer at:

```
https://sepolia.etherscan.io/address/0xYourDeployedAddress
```

Re-running the same deploy command is safe: Hardhat Ignition tracks completed deployments per
network and will not redeploy `UsernameRegistry` unless its journal is reset.
