import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { normalizeAaveEvent } from "../src/services/aaveSubgraph.ts";
import type { AaveSubgraphEvent } from "../src/services/aaveSubgraph.ts";

function makeEvent(overrides: Partial<AaveSubgraphEvent> = {}): AaveSubgraphEvent {
  return {
    id: "0xtxhash123",
    txHash: "0xtxhash123",
    timestamp: 1700000000,
    amount: "5000000",
    reserve: {
      symbol: "USDC",
      decimals: 6,
      underlyingAsset: "0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8",
    },
    ...overrides,
  };
}

describe("normalizeAaveEvent", () => {
  it("maps a Supply event to the supply/staking category", () => {
    const tx = normalizeAaveEvent(makeEvent(), "supply");
    assert.equal(tx.operation, "supply");
    assert.equal(tx.category, "staking");
    assert.equal(tx.source, "aave-subgraph");
  });

  it("maps a RedeemUnderlying event to the withdraw/staking category", () => {
    const tx = normalizeAaveEvent(makeEvent(), "withdraw");
    assert.equal(tx.operation, "withdraw");
    assert.equal(tx.category, "staking");
  });

  it("preserves the raw amount as a bigint", () => {
    const tx = normalizeAaveEvent(makeEvent({ amount: "123456789012345678" }), "supply");
    assert.equal(tx.amountRaw, 123456789012345678n);
    assert.equal(typeof tx.amountRaw, "bigint");
  });

  it("takes symbol and decimals from the reserve, not a hardcoded value", () => {
    const dai = normalizeAaveEvent(
      makeEvent({ reserve: { symbol: "DAI", decimals: 18, underlyingAsset: "0xFF34B3d4Aee8ddCd6F9AFFFB6Fe49bD371b8a357" } }),
      "supply",
    );
    assert.equal(dai.tokenSymbol, "DAI");
    assert.equal(dai.amountDecimals, 18);
  });

  it("namespaces the id by source so it can never collide with an Etherscan id", () => {
    const tx = normalizeAaveEvent(makeEvent({ id: "0xabc" }), "supply");
    assert.equal(tx.id, "aave-subgraph:0xabc");
  });

  it("produces a Sepolia explorer link for the tx hash", () => {
    const tx = normalizeAaveEvent(makeEvent({ txHash: "0xdeadbeef" }), "supply");
    assert.equal(tx.explorerUrl, "https://sepolia.etherscan.io/tx/0xdeadbeef");
  });
});
