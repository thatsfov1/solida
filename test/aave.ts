import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { aaveSepoliaReserves, getAaveReserve } from "../src/config/aave.ts";
import { sepoliaStablecoins } from "../src/config/tokens.ts";
import { needsApproval } from "../src/utils/aaveApproval.ts";

describe("needsApproval", () => {
  it("requires approval when allowance is unknown", () => {
    assert.equal(needsApproval(undefined, 1_000_000n), true);
  });

  it("requires approval when allowance is below the requested amount", () => {
    assert.equal(needsApproval(500_000n, 1_000_000n), true);
  });

  it("requires approval when allowance is one unit short", () => {
    assert.equal(needsApproval(999_999n, 1_000_000n), true);
  });

  it("skips approval when allowance exactly covers the amount", () => {
    assert.equal(needsApproval(1_000_000n, 1_000_000n), false);
  });

  it("skips approval when allowance exceeds the amount", () => {
    assert.equal(needsApproval(2_000_000n, 1_000_000n), false);
  });

  it("skips approval for a zero amount regardless of allowance", () => {
    assert.equal(needsApproval(0n, 0n), false);
  });
});

describe("aaveSepoliaReserves", () => {
  it("only lists reserves for tokens present in the app's token configuration", () => {
    assert.ok(aaveSepoliaReserves.length > 0, "expected at least one Aave reserve");
    for (const reserve of aaveSepoliaReserves) {
      const token = sepoliaStablecoins.find((candidate) => candidate.symbol === reserve.symbol);
      assert.ok(token, `expected ${reserve.symbol} to be a configured stablecoin`);
      assert.equal(reserve.underlying.address, token?.address);
    }
  });

  it("gives every reserve a distinct aToken address from its underlying address", () => {
    for (const reserve of aaveSepoliaReserves) {
      assert.notEqual(reserve.aTokenAddress.toLowerCase(), reserve.underlying.address.toLowerCase());
    }
  });

  it("does not list duplicate reserves for the same symbol", () => {
    const symbols = aaveSepoliaReserves.map((reserve) => reserve.symbol);
    assert.equal(new Set(symbols).size, symbols.length);
  });
});

describe("getAaveReserve", () => {
  it("resolves a known symbol", () => {
    const reserve = getAaveReserve("USDC");
    assert.ok(reserve);
    assert.equal(reserve?.symbol, "USDC");
  });

  it("returns undefined for a symbol with no Aave reserve", () => {
    assert.equal(getAaveReserve("NOT_A_RESERVE"), undefined);
  });
});
