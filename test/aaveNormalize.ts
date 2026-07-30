import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { normalizeAaveEvent } from "../src/services/aaveSubgraph.ts";
import type { AaveSubgraphOperation } from "../src/services/aaveSubgraph.ts";

const USDC_ADDRESS = "0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8";
const DAI_ADDRESS = "0xFF34B3d4Aee8ddCd6F9AFFFB6Fe49bD371b8a357";

function makeEvent(overrides: Partial<AaveSubgraphOperation> = {}): AaveSubgraphOperation {
  return {
    id: "0xtxhash123-0",
    txHash: "0xtxhash123",
    timestamp: "1700000000",
    amount: "5000000",
    asset: USDC_ADDRESS,
    blockNumber: "3433200",
    ...overrides,
  };
}

describe("normalizeAaveEvent", () => {
  it("maps a Supply event to the supply/staking category", () => {
    const tx = normalizeAaveEvent(makeEvent(), "supply");
    assert.ok(tx);
    assert.equal(tx.operation, "supply");
    assert.equal(tx.category, "staking");
    assert.equal(tx.source, "aave-subgraph");
  });

  it("maps a Withdraw event to the withdraw/staking category", () => {
    const tx = normalizeAaveEvent(makeEvent(), "withdraw");
    assert.ok(tx);
    assert.equal(tx.operation, "withdraw");
    assert.equal(tx.category, "staking");
  });

  it("preserves the raw amount as a bigint", () => {
    const tx = normalizeAaveEvent(makeEvent({ amount: "123456789012345678" }), "supply");
    assert.ok(tx);
    assert.equal(tx.amountRaw, 123456789012345678n);
    assert.equal(typeof tx.amountRaw, "bigint");
  });

  it("parses the BigInt-scalar timestamp and blockNumber, not left as strings", () => {
    const tx = normalizeAaveEvent(makeEvent({ timestamp: "1700000000", blockNumber: "3433200" }), "supply");
    assert.ok(tx);
    assert.equal(tx.timestamp, 1700000000);
    assert.equal(tx.blockNumber, 3433200n);
    assert.equal(typeof tx.blockNumber, "bigint");
  });

  it("takes symbol and decimals from this app's own Aave reserve config, matched by asset address", () => {
    const dai = normalizeAaveEvent(makeEvent({ asset: DAI_ADDRESS }), "supply");
    assert.ok(dai);
    assert.equal(dai.tokenSymbol, "DAI");
    assert.equal(dai.amountDecimals, 18);
  });

  it("matches the asset address case-insensitively", () => {
    const tx = normalizeAaveEvent(makeEvent({ asset: USDC_ADDRESS.toLowerCase() }), "supply");
    assert.ok(tx);
    assert.equal(tx.tokenSymbol, "USDC");
  });

  it("returns undefined for an asset that isn't one of this app's configured Aave reserves", () => {
    const tx = normalizeAaveEvent(
      makeEvent({ asset: "0x0000000000000000000000000000000000000001" }),
      "supply",
    );
    assert.equal(tx, undefined);
  });

  it("namespaces the id by source so it can never collide with an Etherscan id", () => {
    const tx = normalizeAaveEvent(makeEvent({ id: "0xabc-1" }), "supply");
    assert.ok(tx);
    assert.equal(tx.id, "aave-subgraph:0xabc-1");
  });

  it("produces a Sepolia explorer link for the tx hash", () => {
    const tx = normalizeAaveEvent(makeEvent({ txHash: "0xdeadbeef" }), "supply");
    assert.ok(tx);
    assert.equal(tx.explorerUrl, "https://sepolia.etherscan.io/tx/0xdeadbeef");
  });
});
