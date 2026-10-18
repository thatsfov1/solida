import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { BaseError, ContractFunctionRevertedError, UserRejectedRequestError } from "viem";

import { describeAaveErrorCode, describeContractError } from "../src/utils/describeContractError.ts";

describe("describeAaveErrorCode", () => {
  it("maps '51' to a friendly supply-cap-exceeded message", () => {
    const message = describeAaveErrorCode("51");
    assert.ok(message);
    assert.match(message, /supply cap/i);
  });

  it("maps the reserve-state codes used by validateSupply/validateWithdraw", () => {
    assert.match(describeAaveErrorCode("27") ?? "", /inactive/i);
    assert.match(describeAaveErrorCode("28") ?? "", /frozen/i);
    assert.match(describeAaveErrorCode("29") ?? "", /paused/i);
    assert.match(describeAaveErrorCode("32") ?? "", /balance/i);
    assert.match(describeAaveErrorCode("26") ?? "", /amount/i);
  });

  it("is undefined for an unmapped code, so callers can fall back to the raw code", () => {
    assert.equal(describeAaveErrorCode("999"), undefined);
  });
});

describe("describeContractError", () => {
  it("reports a wallet rejection", () => {
    const error = new UserRejectedRequestError(new Error("User rejected the request."));
    assert.equal(describeContractError(error), "Transaction rejected in wallet.");
  });

  it("finds a wallet rejection nested inside another viem error", () => {
    const rejection = new UserRejectedRequestError(new Error("User rejected the request."));
    const wrapper = new BaseError("Request failed", { cause: rejection });
    assert.equal(describeContractError(wrapper), "Transaction rejected in wallet.");
  });

  it("includes the revert reason when there is one", () => {
    const revert = Object.assign(Object.create(ContractFunctionRevertedError.prototype), {
      reason: "ERC20: transfer amount exceeds balance",
    }) as ContractFunctionRevertedError;
    const wrapper = new BaseError("Execution reverted", { cause: revert });
    assert.equal(
      describeContractError(wrapper),
      "Transaction reverted: ERC20: transfer amount exceeds balance",
    );
  });

  it("maps a known Aave revert code to a friendly message", () => {
    const revert = Object.assign(Object.create(ContractFunctionRevertedError.prototype), {
      reason: "51",
    }) as ContractFunctionRevertedError;
    const wrapper = new BaseError("Execution reverted", { cause: revert });
    assert.match(describeContractError(wrapper), /supply cap/i);
  });

  it("maps each UsernameRegistry custom error to a friendly message", () => {
    const expected: Record<string, RegExp> = {
      UsernameInvalidLength: /3-20 characters/,
      UsernameInvalidCharacter: /lowercase letters, digits, or underscores/,
      UsernameAlreadyTaken: /already taken/,
      AccountAlreadyHasUsername: /already has a username/,
      AccountHasNoUsername: /no username yet/,
    };
    for (const [errorName, pattern] of Object.entries(expected)) {
      const revert = Object.assign(Object.create(ContractFunctionRevertedError.prototype), {
        reason: undefined,
        data: { errorName, args: [] },
      }) as ContractFunctionRevertedError;
      const wrapper = new BaseError("Execution reverted", { cause: revert });
      assert.match(describeContractError(wrapper), pattern, errorName);
    }
  });

  it("falls back to the generic message for an unknown custom error", () => {
    const revert = Object.assign(Object.create(ContractFunctionRevertedError.prototype), {
      reason: undefined,
      data: { errorName: "SomethingElse", args: [] },
    }) as ContractFunctionRevertedError;
    const wrapper = new BaseError("Execution reverted", { cause: revert });
    assert.equal(describeContractError(wrapper), "Transaction reverted by the contract.");
  });

  it("falls back to a generic message when a revert has no reason", () => {
    const revert = Object.assign(Object.create(ContractFunctionRevertedError.prototype), {
      reason: undefined,
    }) as ContractFunctionRevertedError;
    const wrapper = new BaseError("Execution reverted", { cause: revert });
    assert.equal(describeContractError(wrapper), "Transaction reverted by the contract.");
  });

  it("uses the short message of an unrecognised viem error", () => {
    assert.equal(describeContractError(new BaseError("Something specific failed")), "Something specific failed");
  });

  it("uses the message of a plain Error", () => {
    assert.equal(describeContractError(new Error("boom")), "boom");
  });

  it("falls back for a non-Error value", () => {
    assert.equal(describeContractError("nope"), "Transaction failed. Please try again.");
  });
});
