import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { formatNominalAmount } from "../src/utils/dashboardAggregate.ts";
import { formatTokenAmount } from "../src/utils/formatTokenAmount.ts";
import { formatSignedByOperation, formatSignedValue } from "../src/utils/signedAmount.ts";

describe("formatTokenAmount", () => {
  it("returns 0 for exact zero", () => {
    assert.equal(formatTokenAmount(0n, 6), "0");
    assert.equal(formatTokenAmount(0n, 18), "0");
  });

  it("keeps all 6 decimals for USDC", () => {
    assert.equal(formatTokenAmount(1_234_567n, 6), "1.234567");
    assert.equal(formatTokenAmount(1n, 6), "0.000001");
  });

  it("truncates DAI (18 decimals) without rounding up", () => {
    assert.equal(formatTokenAmount(999_999_999_999_999_999n, 18), "0.999999");
    assert.equal(formatTokenAmount(9_999_999n * 10n ** 11n, 18), "0.999999");
  });

  it("shows <0.000001 for non-zero amounts below the smallest unit", () => {
    assert.equal(formatTokenAmount(1000n, 18), "<0.000001");
    assert.equal(formatTokenAmount(999_999_999_999n, 18), "<0.000001");
  });

  it("groups thousands", () => {
    assert.equal(formatTokenAmount(1_234_567_890_000n, 6), "1,234,567.89");
  });

  it("trims trailing zeros", () => {
    assert.equal(formatTokenAmount(1_500_000n, 6), "1.5");
    assert.equal(formatTokenAmount(2_000_000n, 6), "2");
  });

  it("derives the threshold from maxFractionDigits", () => {
    assert.equal(formatTokenAmount(9n * 10n ** 15n, 18, 2), "<0.01");
    assert.equal(formatTokenAmount(10n ** 16n, 18, 2), "0.01");
    assert.equal(formatTokenAmount(1999n * 10n ** 15n, 18, 2), "1.99");
  });
});

describe("formatNominalAmount", () => {
  it("returns $0 for exact zero", () => {
    assert.equal(formatNominalAmount(0n), "$0");
  });

  it("returns <$0.01 for 0.009 USD", () => {
    assert.equal(formatNominalAmount(9n * 10n ** 15n), "<$0.01");
    assert.equal(formatNominalAmount(-(9n * 10n ** 15n)), "-<$0.01");
  });

  it("truncates 1.999 to $1.99", () => {
    assert.equal(formatNominalAmount(1999n * 10n ** 15n), "$1.99");
  });
});

describe("signed amount formatting", () => {
  it("formatSignedValue prefixes by value sign, including sub-unit amounts", () => {
    assert.equal(formatSignedValue(1000n, 18), "+<0.000001");
    assert.equal(formatSignedValue(-1000n, 18), "-<0.000001");
    assert.equal(formatSignedValue(1_500_000n, 6), "+1.5");
    assert.equal(formatSignedValue(-1_500_000n, 6), "-1.5");
  });

  it("formatSignedValue leaves exact zero unsigned", () => {
    assert.equal(formatSignedValue(0n, 6), "0");
  });

  it("formatSignedByOperation prefixes by operation, including sub-unit amounts", () => {
    const base = { amountRaw: 1000n, amountDecimals: 18 };
    assert.equal(formatSignedByOperation({ ...base, operation: "incoming" }), "+<0.000001");
    assert.equal(formatSignedByOperation({ ...base, operation: "outgoing" }), "-<0.000001");
    assert.equal(formatSignedByOperation({ ...base, operation: "supply" }), "<0.000001");
  });

  it("formatSignedByOperation keeps exact zero as before", () => {
    const base = { amountRaw: 0n, amountDecimals: 6 };
    assert.equal(formatSignedByOperation({ ...base, operation: "incoming" }), "+0");
    assert.equal(formatSignedByOperation({ ...base, operation: "withdraw" }), "0");
  });
});
