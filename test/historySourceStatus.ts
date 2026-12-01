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

  const empty = (status: SourceStatus) => ({ status, hasData: false });
  const loaded = (status: SourceStatus) => ({ status, hasData: true });

  const TRANSFER_STALE =
    "Transfer history could not be refreshed - showing previously loaded transfers, which may be incomplete.";
  const AAVE_STALE =
    "Aave history could not be refreshed - showing previously loaded Aave operations, which may be incomplete.";

  describe("healthy sources", () => {
    it("is null when both sources are ready, with or without data", () => {
      assert.equal(describeIncompleteHistory(empty(ready), empty(ready)), null);
      assert.equal(describeIncompleteHistory(loaded(ready), loaded(ready)), null);
    });

    it("is null while sources are still loading", () => {
      assert.equal(describeIncompleteHistory(empty(loading), empty(ready)), null);
      assert.equal(describeIncompleteHistory(empty(ready), empty(loading)), null);
      assert.equal(describeIncompleteHistory(loaded(loading), loaded(loading)), null);
    });
  });

  describe("one source down with nothing loaded", () => {
    it("says Aave only when transfer history failed", () => {
      assert.equal(
        describeIncompleteHistory(empty(error), empty(ready)),
        "Showing Aave operations only - transfer history failed to load.",
      );
      assert.equal(
        describeIncompleteHistory(empty(error), loaded(loading)),
        "Showing Aave operations only - transfer history failed to load.",
      );
    });

    it("says Aave only when the Etherscan key is missing", () => {
      assert.equal(
        describeIncompleteHistory(empty(needsConfig), empty(ready)),
        "Showing Aave operations only - transfer history is not configured.",
      );
    });

    it("says transfers only when Aave history failed", () => {
      assert.equal(
        describeIncompleteHistory(empty(ready), empty(error)),
        "Showing transfers only - Aave history failed to load.",
      );
    });

    it("says transfers only when no subgraph is configured", () => {
      assert.equal(
        describeIncompleteHistory(empty(ready), empty(unavailable)),
        "Showing transfers only - Aave history is unavailable.",
      );
      assert.equal(
        describeIncompleteHistory(empty(loading), empty(unavailable)),
        "Showing transfers only - Aave history is unavailable.",
      );
    });
  });

  describe("one source failed after data was loaded", () => {
    it("says transfers could not be refreshed when the other source is healthy", () => {
      assert.equal(describeIncompleteHistory(loaded(error), empty(ready)), TRANSFER_STALE);
      assert.equal(describeIncompleteHistory(loaded(error), loaded(ready)), TRANSFER_STALE);
      assert.equal(describeIncompleteHistory(loaded(error), empty(loading)), TRANSFER_STALE);
    });

    it("says Aave could not be refreshed when the other source is healthy", () => {
      assert.equal(describeIncompleteHistory(empty(ready), loaded(error)), AAVE_STALE);
      assert.equal(describeIncompleteHistory(loaded(ready), loaded(error)), AAVE_STALE);
      assert.equal(describeIncompleteHistory(empty(loading), loaded(error)), AAVE_STALE);
    });

    it("treats an unconfigured source as missing even if hasData is set", () => {
      assert.equal(
        describeIncompleteHistory(loaded(needsConfig), empty(ready)),
        "Showing Aave operations only - transfer history is not configured.",
      );
      assert.equal(
        describeIncompleteHistory(empty(ready), loaded(unavailable)),
        "Showing transfers only - Aave history is unavailable.",
      );
    });
  });

  describe("both sources down", () => {
    it("reports both as missing when neither has data", () => {
      assert.equal(
        describeIncompleteHistory(empty(error), empty(error)),
        "No history can be shown - transfer history failed to load and Aave history failed to load.",
      );
      assert.equal(
        describeIncompleteHistory(empty(needsConfig), empty(unavailable)),
        "No history can be shown - transfer history is not configured and Aave history is unavailable.",
      );
      assert.equal(
        describeIncompleteHistory(empty(error), empty(unavailable)),
        "No history can be shown - transfer history failed to load and Aave history is unavailable.",
      );
      assert.equal(
        describeIncompleteHistory(empty(needsConfig), empty(error)),
        "No history can be shown - transfer history is not configured and Aave history failed to load.",
      );
    });

    it("reports both as not refreshed when both failed after loading data", () => {
      assert.equal(
        describeIncompleteHistory(loaded(error), loaded(error)),
        "Transfer and Aave history could not be refreshed - showing previously loaded activity, which may be incomplete.",
      );
    });

    it("combines a stale transfer source with a missing Aave source", () => {
      assert.equal(
        describeIncompleteHistory(loaded(error), empty(error)),
        `${TRANSFER_STALE} Aave history failed to load.`,
      );
      assert.equal(
        describeIncompleteHistory(loaded(error), empty(unavailable)),
        `${TRANSFER_STALE} Aave history is unavailable.`,
      );
    });

    it("combines a stale Aave source with a missing transfer source", () => {
      assert.equal(
        describeIncompleteHistory(empty(error), loaded(error)),
        `${AAVE_STALE} Transfer history failed to load.`,
      );
      assert.equal(
        describeIncompleteHistory(empty(needsConfig), loaded(error)),
        `${AAVE_STALE} Transfer history is not configured.`,
      );
    });
  });
});
