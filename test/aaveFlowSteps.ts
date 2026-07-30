import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  computeSupplyFlowSteps,
  computeWithdrawFlowSteps,
  type AaveFlowStep,
} from "../src/utils/aaveFlowSteps.ts";

function stateOf(steps: AaveFlowStep[], id: string): string {
  const step = steps.find((candidate) => candidate.id === id);
  assert.ok(step, `expected a "${id}" step`);
  return step.state;
}

describe("computeSupplyFlowSteps", () => {
  it("is on the asset step before an amount is chosen", () => {
    const steps = computeSupplyFlowSteps({
      isAmountChosen: false,
      needsApproval: true,
      supplyStatus: "idle",
      hasApproveTxHash: false,
      hasSupplyTxHash: false,
    });
    assert.equal(stateOf(steps, "asset"), "active");
    assert.equal(stateOf(steps, "approve"), "pending");
    assert.equal(stateOf(steps, "supply"), "pending");
  });

  it("readies the approve step once an amount is chosen and approval is needed", () => {
    const steps = computeSupplyFlowSteps({
      isAmountChosen: true,
      needsApproval: true,
      supplyStatus: "idle",
      hasApproveTxHash: false,
      hasSupplyTxHash: false,
    });
    assert.equal(stateOf(steps, "asset"), "complete");
    assert.equal(stateOf(steps, "approve"), "active");
    assert.equal(stateOf(steps, "supply"), "pending");
  });

  it("skips straight to the ready-to-supply step when allowance is already sufficient", () => {
    const steps = computeSupplyFlowSteps({
      isAmountChosen: true,
      needsApproval: false,
      supplyStatus: "idle",
      hasApproveTxHash: false,
      hasSupplyTxHash: false,
    });
    assert.equal(stateOf(steps, "approve"), "complete");
    assert.equal(stateOf(steps, "supply"), "active");
    const approveStep = steps.find((step) => step.id === "approve");
    assert.match(approveStep?.label ?? "", /Already approved/);
  });

  it("highlights approve while its wallet prompt is open", () => {
    const steps = computeSupplyFlowSteps({
      isAmountChosen: true,
      needsApproval: true,
      supplyStatus: "wallet_confirmation",
      hasApproveTxHash: false,
      hasSupplyTxHash: false,
    });
    assert.equal(stateOf(steps, "approve"), "active");
    assert.equal(stateOf(steps, "supply"), "pending");
  });

  it("moves the wallet prompt to the supply step once approval has a hash", () => {
    const steps = computeSupplyFlowSteps({
      isAmountChosen: true,
      needsApproval: true,
      supplyStatus: "wallet_confirmation",
      hasApproveTxHash: true,
      hasSupplyTxHash: false,
    });
    assert.equal(stateOf(steps, "approve"), "complete");
    assert.equal(stateOf(steps, "supply"), "active");
  });

  it("highlights confirmed while the supply tx is pending", () => {
    const steps = computeSupplyFlowSteps({
      isAmountChosen: true,
      needsApproval: true,
      supplyStatus: "supply_pending",
      hasApproveTxHash: true,
      hasSupplyTxHash: true,
    });
    assert.equal(stateOf(steps, "supply"), "complete");
    assert.equal(stateOf(steps, "confirmed"), "active");
  });

  it("completes every step on success", () => {
    const steps = computeSupplyFlowSteps({
      isAmountChosen: true,
      needsApproval: true,
      supplyStatus: "success",
      hasApproveTxHash: true,
      hasSupplyTxHash: true,
    });
    for (const step of steps) assert.equal(step.state, "complete");
  });

  it("flags approve as errored when it fails before any approve hash exists", () => {
    const steps = computeSupplyFlowSteps({
      isAmountChosen: true,
      needsApproval: true,
      supplyStatus: "error",
      hasApproveTxHash: false,
      hasSupplyTxHash: false,
    });
    assert.equal(stateOf(steps, "approve"), "error");
    assert.equal(stateOf(steps, "supply"), "pending");
  });

  it("flags the wallet-confirm step as errored when the supply prompt itself was rejected", () => {
    const steps = computeSupplyFlowSteps({
      isAmountChosen: true,
      needsApproval: true,
      supplyStatus: "error",
      hasApproveTxHash: true,
      hasSupplyTxHash: false,
    });
    assert.equal(stateOf(steps, "approve"), "complete");
    assert.equal(stateOf(steps, "supply"), "error");
  });

  it("flags the confirmed step as errored when a submitted supply tx reverted on-chain", () => {
    const steps = computeSupplyFlowSteps({
      isAmountChosen: true,
      needsApproval: true,
      supplyStatus: "error",
      hasApproveTxHash: true,
      hasSupplyTxHash: true,
    });
    assert.equal(stateOf(steps, "supply"), "complete");
    assert.equal(stateOf(steps, "confirmed"), "error");
  });
});

describe("computeWithdrawFlowSteps", () => {
  it("is on the asset step before an amount is chosen", () => {
    const steps = computeWithdrawFlowSteps({ isAmountChosen: false, withdrawStatus: "idle", hasTxHash: false });
    assert.equal(stateOf(steps, "asset"), "active");
    assert.equal(stateOf(steps, "wallet"), "pending");
  });

  it("readies the wallet step once an amount (or withdraw-all) is chosen", () => {
    const steps = computeWithdrawFlowSteps({ isAmountChosen: true, withdrawStatus: "idle", hasTxHash: false });
    assert.equal(stateOf(steps, "asset"), "complete");
    assert.equal(stateOf(steps, "wallet"), "active");
  });

  it("highlights confirmed while pending", () => {
    const steps = computeWithdrawFlowSteps({ isAmountChosen: true, withdrawStatus: "withdraw_pending", hasTxHash: true });
    assert.equal(stateOf(steps, "wallet"), "complete");
    assert.equal(stateOf(steps, "confirmed"), "active");
  });

  it("completes every step on success", () => {
    const steps = computeWithdrawFlowSteps({ isAmountChosen: true, withdrawStatus: "success", hasTxHash: true });
    for (const step of steps) assert.equal(step.state, "complete");
  });

  it("flags the wallet step as errored when rejected before any hash exists", () => {
    const steps = computeWithdrawFlowSteps({ isAmountChosen: true, withdrawStatus: "error", hasTxHash: false });
    assert.equal(stateOf(steps, "wallet"), "error");
  });

  it("flags the confirmed step as errored when a submitted withdrawal reverted on-chain", () => {
    const steps = computeWithdrawFlowSteps({ isAmountChosen: true, withdrawStatus: "error", hasTxHash: true });
    assert.equal(stateOf(steps, "wallet"), "complete");
    assert.equal(stateOf(steps, "confirmed"), "error");
  });
});
