import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  deriveAaveSourceStatus,
  deriveTransferSourceStatus,
  describeIncompleteHistory,
  type SourceStatus,
} from "../src/utils/historySourceStatus.ts";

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

describe("describeIncompleteHistory", () => {
  const ready: SourceStatus = { label: "ready", text: "Ready" };
  const loading: SourceStatus = { label: "loading", text: "Loading" };
  const error: SourceStatus = { label: "error", text: "Error" };
  const unavailable: SourceStatus = { label: "unavailable", text: "Unavailable" };
  const needsConfig: SourceStatus = { label: "requires_configuration", text: "Requires configuration" };

  it("is null when both sources are ready", () => {
    assert.equal(describeIncompleteHistory(ready, ready), null);
  });

  it("is null while sources are still loading", () => {
    assert.equal(describeIncompleteHistory(loading, ready), null);
    assert.equal(describeIncompleteHistory(ready, loading), null);
    assert.equal(describeIncompleteHistory(loading, loading), null);
  });

  it("says Aave only when transfer history failed", () => {
    assert.equal(
      describeIncompleteHistory(error, ready),
      "Showing Aave operations only - transfer history failed to load.",
    );
    assert.equal(
      describeIncompleteHistory(error, loading),
      "Showing Aave operations only - transfer history failed to load.",
    );
  });

  it("says Aave only when the Etherscan key is missing", () => {
    assert.equal(
      describeIncompleteHistory(needsConfig, ready),
      "Showing Aave operations only - transfer history is not configured.",
    );
  });

  it("says transfers only when Aave history failed", () => {
    assert.equal(
      describeIncompleteHistory(ready, error),
      "Showing transfers only - Aave history failed to load.",
    );
  });

  it("says transfers only when no subgraph is configured", () => {
    assert.equal(
      describeIncompleteHistory(ready, unavailable),
      "Showing transfers only - Aave history is unavailable.",
    );
    assert.equal(
      describeIncompleteHistory(loading, unavailable),
      "Showing transfers only - Aave history is unavailable.",
    );
  });

  it("reports both sources when both are down", () => {
    assert.equal(
      describeIncompleteHistory(error, error),
      "No history can be shown - transfer history failed to load and Aave history failed to load.",
    );
    assert.equal(
      describeIncompleteHistory(needsConfig, unavailable),
      "No history can be shown - transfer history is not configured and Aave history is unavailable.",
    );
    assert.equal(
      describeIncompleteHistory(error, unavailable),
      "No history can be shown - transfer history failed to load and Aave history is unavailable.",
    );
    assert.equal(
      describeIncompleteHistory(needsConfig, error),
      "No history can be shown - transfer history is not configured and Aave history failed to load.",
    );
  });
});
