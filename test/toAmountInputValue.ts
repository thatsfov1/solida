import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { toAmountInputValue } from "../src/utils/toAmountInputValue.ts";
import { validateAmount } from "../src/utils/transferValidation.ts";

describe("toAmountInputValue", () => {
  it("has no thousands separators for balances >= 1000", () => {
    assert.equal(toAmountInputValue(1_234_567_890n, 6), "1234.56789");
  });

  it("keeps all 18 decimals for DAI", () => {
    assert.equal(toAmountInputValue(1_000_000_000_000_000_001n, 18), "1.000000000000000001");
  });

  it("never uses exponent notation", () => {
    assert.equal(toAmountInputValue(1n, 18), "0.000000000000000001");
  });

  for (const [label, balance, decimals] of [
    ["USDC", 12_345_678_901n, 6],
    ["DAI with remainder below 6 places", 1_234_500_000_000_123_456_789n, 18],
  ] as const) {
    it(`round-trips through validateAmount (${label})`, () => {
      const result = validateAmount(toAmountInputValue(balance, decimals), decimals, balance, "TKN");
      assert.equal(result.valid, true);
      if (result.valid) assert.equal(result.amount, balance);
    });
  }
});
