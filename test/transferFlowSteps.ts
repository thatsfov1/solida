import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { computeTransferFlowSteps, type TransferFlowStep } from "../src/utils/transferFlowSteps.ts";

function stateOf(steps: TransferFlowStep[], id: TransferFlowStep["id"]): string {
  const step = steps.find((candidate) => candidate.id === id);
  assert.ok(step, `expected a "${id}" step`);
  return step.state;
}

describe("computeTransferFlowSteps", () => {
  it("is on the recipient step before anything is entered", () => {
    const steps = computeTransferFlowSteps({
      isRecipientResolved: false,
      isRecipientResolving: false,
      isAmountValid: false,
      transferStatus: "idle",
      hasTxHash: false,
    });
    assert.equal(stateOf(steps, "recipient"), "active");
    assert.equal(stateOf(steps, "amount"), "pending");
    assert.equal(stateOf(steps, "wallet"), "pending");
    assert.equal(stateOf(steps, "confirmed"), "pending");
  });

  it("labels the recipient step as verifying while a username is resolving", () => {
    const steps = computeTransferFlowSteps({
      isRecipientResolved: false,
      isRecipientResolving: true,
      isAmountValid: false,
      transferStatus: "idle",
      hasTxHash: false,
    });
    const recipient = steps.find((step) => step.id === "recipient");
    assert.equal(recipient?.state, "active");
    assert.match(recipient?.label ?? "", /Verifying/);
  });

  it("moves to the amount step once the recipient resolves, before an amount is entered", () => {
    const steps = computeTransferFlowSteps({
      isRecipientResolved: true,
      isRecipientResolving: false,
      isAmountValid: false,
      transferStatus: "idle",
      hasTxHash: false,
    });
    assert.equal(stateOf(steps, "recipient"), "complete");
    assert.equal(stateOf(steps, "amount"), "active");
    assert.equal(stateOf(steps, "wallet"), "pending");
  });

  it("readies the wallet step once recipient and amount are both valid", () => {
    const steps = computeTransferFlowSteps({
      isRecipientResolved: true,
      isRecipientResolving: false,
      isAmountValid: true,
      transferStatus: "idle",
      hasTxHash: false,
    });
    assert.equal(stateOf(steps, "recipient"), "complete");
    assert.equal(stateOf(steps, "amount"), "complete");
    assert.equal(stateOf(steps, "wallet"), "active");
    assert.equal(stateOf(steps, "confirmed"), "pending");
  });

  it("highlights the wallet step while awaiting wallet confirmation", () => {
    const steps = computeTransferFlowSteps({
      isRecipientResolved: true,
      isRecipientResolving: false,
      isAmountValid: true,
      transferStatus: "wallet_confirmation",
      hasTxHash: false,
    });
    assert.equal(stateOf(steps, "wallet"), "active");
    assert.equal(stateOf(steps, "confirmed"), "pending");
  });

  it("highlights the confirmed step once the tx is submitted and pending", () => {
    const steps = computeTransferFlowSteps({
      isRecipientResolved: true,
      isRecipientResolving: false,
      isAmountValid: true,
      transferStatus: "pending",
      hasTxHash: true,
    });
    assert.equal(stateOf(steps, "wallet"), "complete");
    assert.equal(stateOf(steps, "confirmed"), "active");
  });

  it("completes every step on success", () => {
    const steps = computeTransferFlowSteps({
      isRecipientResolved: true,
      isRecipientResolving: false,
      isAmountValid: true,
      transferStatus: "success",
      hasTxHash: true,
    });
    for (const step of steps) {
      assert.equal(step.state, "complete");
    }
  });

  it("flags the wallet step as errored when the write itself failed before any hash existed", () => {
    const steps = computeTransferFlowSteps({
      isRecipientResolved: true,
      isRecipientResolving: false,
      isAmountValid: true,
      transferStatus: "error",
      hasTxHash: false,
    });
    assert.equal(stateOf(steps, "wallet"), "error");
    assert.equal(stateOf(steps, "confirmed"), "pending");
  });

  it("flags the confirmed step as errored when a submitted tx reverted on-chain", () => {
    const steps = computeTransferFlowSteps({
      isRecipientResolved: true,
      isRecipientResolving: false,
      isAmountValid: true,
      transferStatus: "error",
      hasTxHash: true,
    });
    assert.equal(stateOf(steps, "wallet"), "complete");
    assert.equal(stateOf(steps, "confirmed"), "error");
  });
});
