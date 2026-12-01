import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { filterIncludesTransfers, filterTransactions } from "../src/utils/transactionFilter.ts";
import type { HistoryTransaction } from "../src/types/transaction.ts";

function makeTx(overrides: Partial<HistoryTransaction>): HistoryTransaction {
  return {
    id: "id",
    category: "transfer",
    operation: "outgoing",
    hash: "0xabc",
    blockNumber: 1n,
    timestamp: 1700000000,
    tokenSymbol: "USDC",
    tokenAddress: undefined,
    amountRaw: 1_000_000n,
    amountDecimals: 6,
    counterparty: undefined,
    chainId: 11155111,
    explorerUrl: "https://sepolia.etherscan.io/tx/0xabc",
    source: "etherscan",
    ...overrides,
  };
}

describe("filterTransactions", () => {
  const transfer = makeTx({ id: "t1", category: "transfer" });
  const supply = makeTx({ id: "s1", category: "staking", operation: "supply", source: "aave-subgraph" });
  const withdraw = makeTx({ id: "s2", category: "staking", operation: "withdraw", source: "aave-subgraph" });
  const list = [transfer, supply, withdraw];

  it("returns every transaction for 'all'", () => {
    assert.deepEqual(filterTransactions(list, "all"), list);
  });

  it("returns only transfer-category transactions for 'transfers'", () => {
    const result = filterTransactions(list, "transfers");
    assert.deepEqual(result, [transfer]);
  });

  it("returns only staking-category transactions for 'staking'", () => {
    const result = filterTransactions(list, "staking");
    assert.deepEqual(result, [supply, withdraw]);
  });

  it("does not mutate the input array", () => {
    const copy = [...list];
    filterTransactions(list, "transfers");
    assert.deepEqual(list, copy);
  });
});

describe("filterIncludesTransfers", () => {
  it("is true for 'all' and 'transfers'", () => {
    assert.equal(filterIncludesTransfers("all"), true);
    assert.equal(filterIncludesTransfers("transfers"), true);
  });

  it("is false for the Aave-only 'staking' filter", () => {
    assert.equal(filterIncludesTransfers("staking"), false);
  });
});
