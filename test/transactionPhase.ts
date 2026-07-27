import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { deriveTransactionPhase } from "../src/utils/transactionPhase.ts";

describe("deriveTransactionPhase", () => {
  it("is idle before any write has been submitted", () => {
    assert.equal(deriveTransactionPhase("idle", "pending"), "idle");
  });

  it("is wallet_confirmation while the wallet prompt is open", () => {
    assert.equal(deriveTransactionPhase("pending", "pending"), "wallet_confirmation");
  });

  it("is error if the write itself was rejected or failed, before any receipt exists", () => {
    assert.equal(deriveTransactionPhase("error", "pending"), "error");
  });

  it("is confirming once the write succeeded but the receipt hasn't resolved yet", () => {
    assert.equal(deriveTransactionPhase("success", "pending"), "confirming");
  });

  it("is success once both the write and the receipt succeeded", () => {
    assert.equal(deriveTransactionPhase("success", "success"), "success");
  });

  it("is error if the transaction was mined but reverted", () => {
    assert.equal(deriveTransactionPhase("success", "error"), "error");
  });

  it("a write-level error always wins, even if a stale receipt looks successful", () => {
    // Defensive: writeStatus is checked first, so a stale/leftover receipt
    // status can never mask a failed or not-yet-submitted write.
    assert.equal(deriveTransactionPhase("error", "success"), "error");
    assert.equal(deriveTransactionPhase("idle", "success"), "idle");
  });
});
