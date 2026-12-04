import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { sortAndDedupe } from "../src/utils/combineTransactions.ts";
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

describe("sortAndDedupe", () => {
  it("sorts by timestamp descending", () => {
    const older = makeTx({ id: "a", timestamp: 1000 });
    const newer = makeTx({ id: "b", timestamp: 2000 });
    const result = sortAndDedupe([older, newer]);
    assert.deepEqual(result.map((tx) => tx.id), ["b", "a"]);
  });

  it("falls back to blockNumber when timestamps are missing", () => {
    const lowBlock = makeTx({ id: "a", timestamp: undefined, blockNumber: 100n });
    const highBlock = makeTx({ id: "b", timestamp: undefined, blockNumber: 200n });
    const result = sortAndDedupe([lowBlock, highBlock]);
    assert.deepEqual(result.map((tx) => tx.id), ["b", "a"]);
  });

  it("falls back to id when both timestamp and blockNumber are missing", () => {
    const a = makeTx({ id: "aaa", timestamp: undefined, blockNumber: undefined });
    const b = makeTx({ id: "bbb", timestamp: undefined, blockNumber: undefined });
    const result = sortAndDedupe([a, b]);
    assert.deepEqual(result.map((tx) => tx.id), ["bbb", "aaa"]);
  });

  it("dedupes only exact id matches", () => {
    const original = makeTx({ id: "dup", timestamp: 1000 });
    const duplicate = makeTx({ id: "dup", timestamp: 1000 });
    const result = sortAndDedupe([original, duplicate]);
    assert.equal(result.length, 1);
  });

  it("keeps two distinct events that share the same tx hash", () => {
    const first = makeTx({ id: "etherscan:0xabc:contractA", hash: "0xabc" });
    const second = makeTx({ id: "etherscan:0xabc:contractB", hash: "0xabc" });
    const result = sortAndDedupe([first, second]);
    assert.equal(result.length, 2);
  });

  it("drops an Etherscan transfer sharing its tx hash with an Aave supply", () => {
    const transfer = makeTx({ id: "etherscan:0xabc", hash: "0xABC" });
    const supply = makeTx({
      id: "aave-subgraph:1",
      hash: "0xabc",
      category: "staking",
      operation: "supply",
      source: "aave-subgraph",
    });
    const result = sortAndDedupe([transfer, supply]);
    assert.deepEqual(result.map((tx) => tx.id), ["aave-subgraph:1"]);
  });

  it("keeps an Etherscan transfer with no matching Aave operation", () => {
    const transfer = makeTx({ id: "etherscan:0xdef", hash: "0xdef", timestamp: 2000 });
    const supply = makeTx({
      id: "aave-subgraph:1",
      hash: "0xabc",
      category: "staking",
      operation: "supply",
      source: "aave-subgraph",
      timestamp: 1000,
    });
    const result = sortAndDedupe([transfer, supply]);
    assert.deepEqual(result.map((tx) => tx.id), ["etherscan:0xdef", "aave-subgraph:1"]);
  });
});
