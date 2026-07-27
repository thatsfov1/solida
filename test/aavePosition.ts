import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { AaveReserveConfig } from "../src/config/aave.ts";
import type { StablecoinConfig } from "../src/config/tokens.ts";
import type { HistoryTransaction } from "../src/types/transaction.ts";
import {
  calculateAavePosition,
  calculateEstimatedYield,
  calculateNetPrincipal,
  isHistoryReliable,
  walletOnlyPosition,
  type AaveHistoryReliability,
} from "../src/utils/aavePosition.ts";

const RELIABLE: AaveHistoryReliability = {
  isConfigured: true,
  isError: false,
  isLoading: false,
  possiblyTruncated: false,
};

function makeToken(overrides: Partial<StablecoinConfig> = {}): StablecoinConfig {
  return {
    symbol: "USDC",
    name: "USD Coin (Test)",
    address: "0x1111111111111111111111111111111111111111",
    decimals: 6,
    explorerUrl: "https://sepolia.etherscan.io/address/0x1111111111111111111111111111111111111111",
    ...overrides,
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

function makeEvent(overrides: Partial<HistoryTransaction> = {}): HistoryTransaction {
  return {
    id: "aave-subgraph:1",
    category: "staking",
    operation: "supply",
    hash: "0xabc",
    blockNumber: undefined,
    timestamp: 1700000000,
    tokenSymbol: "USDC",
    tokenAddress: "0x1111111111111111111111111111111111111111",
    amountRaw: 1_000_000n,
    amountDecimals: 6,
    counterparty: undefined,
    chainId: 11155111,
    explorerUrl: "https://sepolia.etherscan.io/tx/0xabc",
    source: "aave-subgraph",
    ...overrides,
  };
}

describe("isHistoryReliable", () => {
  it("is true only when configured, error-free, not loading, and not truncated", () => {
    assert.equal(isHistoryReliable(RELIABLE), true);
  });

  it("is false when the subgraph isn't configured", () => {
    assert.equal(isHistoryReliable({ ...RELIABLE, isConfigured: false }), false);
  });

  it("is false on error, while loading, or when possibly truncated", () => {
    assert.equal(isHistoryReliable({ ...RELIABLE, isError: true }), false);
    assert.equal(isHistoryReliable({ ...RELIABLE, isLoading: true }), false);
    assert.equal(isHistoryReliable({ ...RELIABLE, possiblyTruncated: true }), false);
  });
});

describe("calculateNetPrincipal", () => {
  it("sums supply minus withdraw using bigint, decimal-safe arithmetic", () => {
    const supply = [makeEvent({ amountRaw: 5_000_000n }), makeEvent({ id: "2", amountRaw: 2_500_000n })];
    const withdraw = [makeEvent({ id: "3", operation: "withdraw", amountRaw: 1_000_000n })];

    const result = calculateNetPrincipal(supply, withdraw);

    assert.equal(result.suppliedTotal, 7_500_000n);
    assert.equal(result.withdrawnTotal, 1_000_000n);
    assert.equal(result.netPrincipal, 6_500_000n);
  });

  it("returns zero net principal for no events, not undefined", () => {
    const result = calculateNetPrincipal([], []);
    assert.equal(result.suppliedTotal, 0n);
    assert.equal(result.withdrawnTotal, 0n);
    assert.equal(result.netPrincipal, 0n);
  });

  it("allows a negative net principal when withdrawals exceed verified supplies", () => {
    const supply = [makeEvent({ amountRaw: 1_000_000n })];
    const withdraw = [makeEvent({ id: "2", operation: "withdraw", amountRaw: 4_000_000n })];

    const result = calculateNetPrincipal(supply, withdraw);
    assert.equal(result.netPrincipal, -3_000_000n);
  });
});

describe("calculateEstimatedYield", () => {
  it("is positive when the aToken balance exceeds net principal", () => {
    const result = calculateEstimatedYield(1_050_000n, false, 1_000_000n, RELIABLE);
    assert.deepEqual(result, { status: "available", amountRaw: 50_000n });
  });

  it("is negative when aTokens were moved out of the wallet outside supply/withdraw", () => {
    const result = calculateEstimatedYield(400_000n, false, 1_000_000n, RELIABLE);
    assert.deepEqual(result, { status: "available", amountRaw: -600_000n });
  });

  it("is exactly zero right after a supply with no accrual yet", () => {
    const result = calculateEstimatedYield(1_000_000n, false, 1_000_000n, RELIABLE);
    assert.deepEqual(result, { status: "available", amountRaw: 0n });
  });

  it("is unavailable when no history source is configured", () => {
    const result = calculateEstimatedYield(1_000_000n, false, 1_000_000n, {
      ...RELIABLE,
      isConfigured: false,
    });
    assert.equal(result.status, "unavailable");
  });

  it("is unavailable when history failed to load", () => {
    const result = calculateEstimatedYield(1_000_000n, false, 1_000_000n, { ...RELIABLE, isError: true });
    assert.equal(result.status, "unavailable");
  });

  it("is unavailable while history is still loading", () => {
    const result = calculateEstimatedYield(1_000_000n, false, 1_000_000n, { ...RELIABLE, isLoading: true });
    assert.equal(result.status, "unavailable");
  });

  it("is unavailable when history may be truncated, naming the honest reason", () => {
    const result = calculateEstimatedYield(1_000_000n, false, 1_000_000n, {
      ...RELIABLE,
      possiblyTruncated: true,
    });
    assert.equal(result.status, "unavailable");
    if (result.status === "unavailable") {
      assert.match(result.reason, /may be missing/);
    }
  });

  it("is unavailable when the aToken balance failed to load", () => {
    const result = calculateEstimatedYield(undefined, true, 1_000_000n, RELIABLE);
    assert.equal(result.status, "unavailable");
  });

  it("is unavailable when the aToken balance simply hasn't loaded yet", () => {
    const result = calculateEstimatedYield(undefined, false, 1_000_000n, RELIABLE);
    assert.equal(result.status, "unavailable");
  });
});

describe("calculateAavePosition", () => {
  it("keeps wallet balance and aToken balance distinct, never conflated", () => {
    const token = makeToken();
    const reserve = makeReserve(token);

    const position = calculateAavePosition({
      token,
      reserve,
      walletBalance: 250_000n,
      walletBalanceError: false,
      aTokenBalance: 1_000_000n,
      aTokenBalanceError: false,
      supplyEvents: [makeEvent({ amountRaw: 1_000_000n })],
      withdrawEvents: [],
      reliability: RELIABLE,
    });

    assert.equal(position.walletBalance, 250_000n);
    assert.equal(position.aTokenBalance, 1_000_000n);
    assert.notEqual(position.walletBalance, position.aTokenBalance);
  });

  it("computes net principal and yield together for a reliable history", () => {
    const token = makeToken();
    const reserve = makeReserve(token);

    const position = calculateAavePosition({
      token,
      reserve,
      walletBalance: 0n,
      walletBalanceError: false,
      aTokenBalance: 1_100_000n,
      aTokenBalanceError: false,
      supplyEvents: [makeEvent({ amountRaw: 1_000_000n })],
      withdrawEvents: [],
      reliability: RELIABLE,
    });

    assert.equal(position.netPrincipal, 1_000_000n);
    assert.deepEqual(position.yield, { status: "available", amountRaw: 100_000n });
  });

  it("leaves net principal undefined (not zero) when history is unreliable", () => {
    const token = makeToken();
    const reserve = makeReserve(token);

    const position = calculateAavePosition({
      token,
      reserve,
      walletBalance: 0n,
      walletBalanceError: false,
      aTokenBalance: 1_000_000n,
      aTokenBalanceError: false,
      supplyEvents: [makeEvent({ amountRaw: 1_000_000n })],
      withdrawEvents: [],
      reliability: { ...RELIABLE, isConfigured: false },
    });

    assert.equal(position.netPrincipal, undefined);
    assert.equal(position.yield.status, "unavailable");
  });
});

describe("walletOnlyPosition", () => {
  it("marks a token with no Aave reserve as yield-unavailable, naming the symbol", () => {
    const token = makeToken({ symbol: "FAKE" });
    const position = walletOnlyPosition(token, 5_000_000n, false);

    assert.equal(position.reserve, undefined);
    assert.equal(position.aTokenBalance, undefined);
    assert.equal(position.walletBalance, 5_000_000n);
    assert.equal(position.yield.status, "unavailable");
    if (position.yield.status === "unavailable") {
      assert.match(position.yield.reason, /FAKE/);
    }
  });
});
