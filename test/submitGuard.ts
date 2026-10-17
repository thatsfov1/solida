import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isAaveSubmitDisabled, isTransferSubmitDisabled } from "../src/utils/submitGuard.ts";
import type { ResolvedRecipient } from "../src/utils/recipientResolution.ts";
import type { AmountValidationResult } from "../src/utils/transferValidation.ts";

const ADDRESS = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC";

const validRecipient: ResolvedRecipient = {
  status: "resolved",
  source: "address",
  result: { valid: true, address: ADDRESS },
};
const validAmount: AmountValidationResult = { valid: true, amount: 5n };
const invalidAmount: AmountValidationResult = { valid: false, error: "Amount exceeds your USDC balance." };

function transfer(overrides: Partial<Parameters<typeof isTransferSubmitDisabled>[0]> = {}) {
  return isTransferSubmitDisabled({
    isBusy: false,
    recipientInput: ADDRESS,
    amountInput: "5",
    recipientOutcome: validRecipient,
    recipientErrorMessage: undefined,
    amountResult: validAmount,
    ...overrides,
  });
}

describe("isTransferSubmitDisabled", () => {
  it("is enabled for valid input", () => {
    assert.equal(transfer(), false);
  });

  it("stays enabled for an empty form so required-field messages can appear", () => {
    assert.equal(
      transfer({
        recipientInput: "",
        amountInput: "",
        recipientOutcome: { status: "empty" },
        amountResult: { valid: false, error: "Amount is required." },
      }),
      false,
    );
  });

  it("is disabled while busy", () => {
    assert.equal(transfer({ isBusy: true }), true);
  });

  it("is disabled for a non-empty invalid address", () => {
    assert.equal(
      transfer({
        recipientInput: "not-an-address",
        recipientOutcome: {
          status: "resolved",
          source: "address",
          result: { valid: false, error: "Enter a valid EVM address." },
        },
        recipientErrorMessage: "Enter a valid EVM address.",
      }),
      true,
    );
  });

  it("is disabled while a @username is resolving", () => {
    assert.equal(transfer({ recipientInput: "@alice", recipientOutcome: { status: "resolving" } }), true);
  });

  it("is disabled for an unregistered @username", () => {
    assert.equal(
      transfer({
        recipientInput: "@nobody",
        recipientOutcome: { status: "not_found", error: "@nobody is not registered." },
        recipientErrorMessage: "@nobody is not registered.",
      }),
      true,
    );
  });

  it("is disabled for a non-empty invalid amount", () => {
    assert.equal(transfer({ amountInput: "999", amountResult: invalidAmount }), true);
  });

  it("stays enabled when only the amount is empty", () => {
    assert.equal(
      transfer({ amountInput: "", amountResult: { valid: false, error: "Amount is required." } }),
      false,
    );
  });
});

function aave(overrides: Partial<Parameters<typeof isAaveSubmitDisabled>[0]> = {}) {
  return isAaveSubmitDisabled({
    isBusy: false,
    mode: "supply",
    withdrawAll: false,
    amountInput: "5",
    amountResult: validAmount,
    aTokenBalance: 10n,
    ...overrides,
  });
}

describe("isAaveSubmitDisabled", () => {
  it("is enabled for a valid supply", () => {
    assert.equal(aave(), false);
  });

  it("stays enabled for an empty amount", () => {
    assert.equal(
      aave({ amountInput: "", amountResult: { valid: false, error: "Amount is required." } }),
      false,
    );
  });

  it("is disabled while busy", () => {
    assert.equal(aave({ isBusy: true }), true);
  });

  it("is disabled for a non-empty invalid supply amount", () => {
    assert.equal(aave({ amountInput: "999", amountResult: invalidAmount }), true);
  });

  it("is disabled for a non-empty invalid withdraw amount", () => {
    assert.equal(aave({ mode: "withdraw", amountInput: "999", amountResult: invalidAmount }), true);
  });

  it("is enabled for a valid withdraw amount", () => {
    assert.equal(aave({ mode: "withdraw" }), false);
  });

  it("withdraw-all is enabled only when aTokenBalance > 0", () => {
    const base = { mode: "withdraw" as const, withdrawAll: true, amountInput: "", amountResult: undefined };
    assert.equal(aave({ ...base, aTokenBalance: 1n }), false);
    assert.equal(aave({ ...base, aTokenBalance: 0n }), true);
    assert.equal(aave({ ...base, aTokenBalance: undefined }), true);
  });

  it("ignores the withdrawAll flag in supply mode", () => {
    assert.equal(aave({ withdrawAll: true, aTokenBalance: 0n }), false);
  });
});
