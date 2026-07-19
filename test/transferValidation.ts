import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { validateAmount, validateRecipient } from "../src/utils/transferValidation.ts";

const CONNECTED_ADDRESS = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
const OTHER_ADDRESS = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC";
const OTHER_ADDRESS_LOWERCASE = OTHER_ADDRESS.toLowerCase();
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

describe("validateRecipient", () => {
  it("rejects an empty address", () => {
    const result = validateRecipient("", CONNECTED_ADDRESS);
    assert.equal(result.valid, false);
  });

  it("rejects a malformed address", () => {
    const result = validateRecipient("not-an-address", CONNECTED_ADDRESS);
    assert.equal(result.valid, false);
  });

  it("rejects the zero address", () => {
    const result = validateRecipient(ZERO_ADDRESS, CONNECTED_ADDRESS);
    assert.equal(result.valid, false);
  });

  it("rejects sending to the connected wallet itself", () => {
    const result = validateRecipient(CONNECTED_ADDRESS, CONNECTED_ADDRESS);
    assert.equal(result.valid, false);
  });

  it("rejects self-transfer regardless of input casing", () => {
    const result = validateRecipient(
      CONNECTED_ADDRESS.toLowerCase(),
      CONNECTED_ADDRESS,
    );
    assert.equal(result.valid, false);
  });

  it("accepts a valid, distinct address and returns it checksummed", () => {
    const result = validateRecipient(OTHER_ADDRESS_LOWERCASE, CONNECTED_ADDRESS);
    assert.equal(result.valid, true);
    if (result.valid) {
      assert.equal(result.address, OTHER_ADDRESS);
    }
  });

  it("accepts a valid address when no wallet is connected", () => {
    const result = validateRecipient(OTHER_ADDRESS, undefined);
    assert.equal(result.valid, true);
  });
});

describe("validateAmount", () => {
  it("rejects an empty amount", () => {
    const result = validateAmount("", 6, undefined, "USDC");
    assert.equal(result.valid, false);
  });

  it("rejects a non-numeric amount", () => {
    const result = validateAmount("abc", 6, undefined, "USDC");
    assert.equal(result.valid, false);
  });

  it("rejects a negative amount", () => {
    const result = validateAmount("-5", 6, undefined, "USDC");
    assert.equal(result.valid, false);
  });

  it("rejects zero", () => {
    const result = validateAmount("0", 6, undefined, "USDC");
    assert.equal(result.valid, false);
  });

  it("rejects more decimal places than the token supports", () => {
    const result = validateAmount("1.1234567", 6, undefined, "USDC");
    assert.equal(result.valid, false);
  });

  it("accepts an amount using exactly the token's decimal precision", () => {
    const result = validateAmount("1.123456", 6, undefined, "USDC");
    assert.equal(result.valid, true);
    if (result.valid) {
      assert.equal(result.amount, 1123456n);
    }
  });

  it("converts using the token's actual decimals, not a hardcoded 18", () => {
    const result = validateAmount("1", 6, undefined, "USDC");
    assert.equal(result.valid, true);
    if (result.valid) {
      assert.equal(result.amount, 1_000_000n);
    }
  });

  it("converts an 18-decimal token correctly", () => {
    const result = validateAmount("1", 18, undefined, "DAI");
    assert.equal(result.valid, true);
    if (result.valid) {
      assert.equal(result.amount, 1_000_000_000_000_000_000n);
    }
  });

  it("accepts a leading-dot amount", () => {
    const result = validateAmount(".5", 6, undefined, "USDC");
    assert.equal(result.valid, true);
    if (result.valid) {
      assert.equal(result.amount, 500_000n);
    }
  });

  it("rejects an amount greater than the available balance", () => {
    const result = validateAmount("10", 6, 5_000_000n, "USDC");
    assert.equal(result.valid, false);
  });

  it("accepts an amount equal to the available balance", () => {
    const result = validateAmount("5", 6, 5_000_000n, "USDC");
    assert.equal(result.valid, true);
  });

  it("skips the balance check when balance data is unavailable", () => {
    const result = validateAmount("1000000", 6, undefined, "USDC");
    assert.equal(result.valid, true);
  });
});
