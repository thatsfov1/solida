import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { deriveAaveSourceStatus, deriveTransferSourceStatus } from "../src/utils/historySourceStatus.ts";

describe("deriveTransferSourceStatus", () => {
  it("is ready when nothing is wrong", () => {
    assert.equal(
      deriveTransferSourceStatus({ missingApiKey: false, isError: false, isLoading: false }).label,
      "ready",
    );
  });

  it("is loading while the query is in flight", () => {
    assert.equal(
      deriveTransferSourceStatus({ missingApiKey: false, isError: false, isLoading: true }).label,
      "loading",
    );
  });

  it("is error when the query failed", () => {
    assert.equal(
      deriveTransferSourceStatus({ missingApiKey: false, isError: true, isLoading: false }).label,
      "error",
    );
  });

  it("requires configuration when the Etherscan API key is missing, even if other flags are set", () => {
    const status = deriveTransferSourceStatus({ missingApiKey: true, isError: true, isLoading: true });
    assert.equal(status.label, "requires_configuration");
  });
});

describe("deriveAaveSourceStatus", () => {
  it("is ready when nothing is wrong", () => {
    assert.equal(deriveAaveSourceStatus({ isUnavailable: false, isError: false, isLoading: false }).label, "ready");
  });

  it("is loading while the query is in flight", () => {
    assert.equal(deriveAaveSourceStatus({ isUnavailable: false, isError: false, isLoading: true }).label, "loading");
  });

  it("is error when a configured subgraph query failed", () => {
    assert.equal(deriveAaveSourceStatus({ isUnavailable: false, isError: true, isLoading: false }).label, "error");
  });

  it("is unavailable (not error) when no subgraph is configured, even if other flags are set", () => {
    const status = deriveAaveSourceStatus({ isUnavailable: true, isError: true, isLoading: true });
    assert.equal(status.label, "unavailable");
  });
});
