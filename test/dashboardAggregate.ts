import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AaveReserveConfig } from "../src/config/aave.ts";
import type { StablecoinConfig } from "../src/config/tokens.ts";
import type { AavePosition } from "../src/utils/aavePosition.ts";
import {
  NOMINAL_DECIMALS,
  aggregateNominal,
  summarizeNominal,
  toNominalUnits,
  type NominalAggregateEntry,
} from "../src/utils/dashboardAggregate.ts";

function makeToken(symbol: string, decimals: number, address: string): StablecoinConfig {
  return {
    symbol,
    name: `${symbol} (Test)`,
    address: address as StablecoinConfig["address"],
    decimals,
    explorerUrl: `https://sepolia.etherscan.io/address/${address}`,
  };
}

function makeReserve(token: StablecoinConfig): AaveReserveConfig {
  return {
    symbol: token.symbol,
    underlying: token,
    aTokenAddress: "0x2222222222222222222222222222222222222222",
    sourceUrl: "https://example.com",
  };
}

const USDC = makeToken("USDC", 6, "0x1111111111111111111111111111111111111111");
const DAI = makeToken("DAI", 18, "0x3333333333333333333333333333333333333333");

function makePosition(overrides: Partial<AavePosition> = {}): AavePosition {
  return {
    token: USDC,
    reserve: makeReserve(USDC),
    walletBalance: 0n,
    walletBalanceError: false,
    aTokenBalance: 0n,
    aTokenBalanceError: false,
    suppliedTotal: 0n,
    withdrawnTotal: 0n,
    netPrincipal: 0n,
    yield: { status: "available", amountRaw: 0n },
    ...overrides,
  };
}

describe("toNominalUnits", () => {
  it("leaves an amount already at NOMINAL_DECIMALS untouched", () => {
    assert.equal(NOMINAL_DECIMALS, 18);
    assert.equal(toNominalUnits(1_000_000_000_000_000_000n, 18), 1_000_000_000_000_000_000n);
  });

  it("scales a 6-decimal amount (USDC/USDT) up to 18 decimals", () => {
    // 1 USDC = 1_000_000 raw at 6 decimals -> 1e18 raw at 18 decimals.
    assert.equal(toNominalUnits(1_000_000n, 6), 1_000_000_000_000_000_000n);
  });

  it("scales an amount with more than NOMINAL_DECIMALS down without going through a float", () => {
    // 1 unit at 20 decimals -> 1 unit at 18 decimals (divide, floor).
    assert.equal(toNominalUnits(100n, 20), 1n);
  });
});

describe("aggregateNominal", () => {
  it("sums entries with different decimals as if each held its $1 peg", () => {
    const entries: NominalAggregateEntry[] = [
      { amount: 1_000_000n, decimals: 6, blocked: false }, // 1 USDC
      { amount: 2_000_000_000_000_000_000n, decimals: 18, blocked: false }, // 2 DAI
    ];

    const result = aggregateNominal(entries, "unused");
    assert.equal(result.status, "available");
    if (result.status === "available") {
      assert.equal(result.amountRaw, 3_000_000_000_000_000_000n); // 3.00 nominal
    }
  });

  it("is unavailable, with the given reason, when any entry is blocked", () => {
    const entries: NominalAggregateEntry[] = [
      { amount: 1_000_000n, decimals: 6, blocked: false },
      { amount: 1_000_000n, decimals: 6, blocked: true },
    ];

    const result = aggregateNominal(entries, "one balance failed to load");
    assert.deepEqual(result, { status: "unavailable", reason: "one balance failed to load" });
  });

  it("is unavailable when an entry hasn't loaded yet (amount undefined)", () => {
    const entries: NominalAggregateEntry[] = [{ amount: undefined, decimals: 6, blocked: false }];
    const result = aggregateNominal(entries, "still loading");
    assert.equal(result.status, "unavailable");
  });

  it("is unavailable for an empty entry list", () => {
    const result = aggregateNominal([], "nothing configured");
    assert.deepEqual(result, { status: "unavailable", reason: "nothing configured" });
  });
});

describe("summarizeNominal", () => {
  it("includes every token (Aave-enabled or not) in the wallet total", () => {
    const noReserveToken = makeToken("FAKE", 6, "0x4444444444444444444444444444444444444444");
    const positions = [
      makePosition({ token: USDC, walletBalance: 1_000_000n }),
      makePosition({
        token: noReserveToken,
        reserve: undefined,
        walletBalance: 2_000_000n,
        aTokenBalance: undefined,
        netPrincipal: undefined,
        yield: { status: "unavailable", reason: "not on Aave" },
      }),
    ];

    const summary = summarizeNominal(positions);
    assert.equal(summary.walletNominal.status, "available");
    if (summary.walletNominal.status === "available") {
      assert.equal(summary.walletNominal.amountRaw, 3_000_000_000_000_000_000n); // 1 + 2 nominal
    }
  });

  it("only includes Aave-enabled reserves in the supplied and yield totals", () => {
    const noReserveToken = makeToken("FAKE", 6, "0x4444444444444444444444444444444444444444");
    const positions = [
      makePosition({ token: USDC, aTokenBalance: 1_000_000n, netPrincipal: 900_000n, yield: { status: "available", amountRaw: 100_000n } }),
      makePosition({
        token: noReserveToken,
        reserve: undefined,
        aTokenBalance: undefined,
        netPrincipal: undefined,
        yield: { status: "unavailable", reason: "not on Aave" },
      }),
    ];

    const summary = summarizeNominal(positions);
    assert.equal(summary.suppliedNominal.status, "available");
    if (summary.suppliedNominal.status === "available") {
      assert.equal(summary.suppliedNominal.amountRaw, 1_000_000_000_000_000_000n);
    }
    assert.equal(summary.yieldNominal.status, "available");
    if (summary.yieldNominal.status === "available") {
      assert.equal(summary.yieldNominal.amountRaw, 100_000_000_000_000_000n);
    }
  });

  it("marks the yield total unavailable when any Aave-enabled reserve's yield is unavailable", () => {
    const positions = [
      makePosition({ token: USDC, yield: { status: "available", amountRaw: 100_000n } }),
      makePosition({
        token: DAI,
        reserve: makeReserve(DAI),
        yield: { status: "unavailable", reason: "history unavailable" },
      }),
    ];

    const summary = summarizeNominal(positions);
    assert.equal(summary.yieldNominal.status, "unavailable");
  });

  it("reports no-reserves-configured distinctly for supplied/yield when nothing is Aave-enabled", () => {
    const noReserveToken = makeToken("FAKE", 6, "0x4444444444444444444444444444444444444444");
    const positions = [
      makePosition({
        token: noReserveToken,
        reserve: undefined,
        aTokenBalance: undefined,
        netPrincipal: undefined,
        yield: { status: "unavailable", reason: "not on Aave" },
      }),
    ];

    const summary = summarizeNominal(positions);
    assert.equal(summary.suppliedNominal.status, "unavailable");
    if (summary.suppliedNominal.status === "unavailable") {
      assert.match(summary.suppliedNominal.reason, /No supported reserves/);
    }
  });
});
