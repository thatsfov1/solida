import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { UseUsernameResolutionResult } from "../src/hooks/useUsernameResolution.ts";
import { getRecipientErrorMessage, resolveRecipient } from "../src/utils/recipientResolution.ts";

const CONNECTED_ADDRESS = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8" as const;
const OTHER_ADDRESS = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC" as const;
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as const;

function addressResolution(): UseUsernameResolutionResult {
  return {
    isUsernameInput: false,
    isRegistryConfigured: true,
    normalizedUsername: undefined,
    isValidFormat: false,
    resolvedAddress: undefined,
    isResolving: false,
    isNotFound: false,
  };
}

function usernameResolution(
  overrides: Partial<UseUsernameResolutionResult> = {},
): UseUsernameResolutionResult {
  return {
    isUsernameInput: true,
    isRegistryConfigured: true,
    normalizedUsername: "alice",
    isValidFormat: true,
    resolvedAddress: undefined,
    isResolving: false,
    isNotFound: false,
    ...overrides,
  };
}

describe("resolveRecipient - direct address input", () => {
  it("reports empty for a blank input", () => {
    const outcome = resolveRecipient("", addressResolution(), CONNECTED_ADDRESS);
    assert.equal(outcome.status, "empty");
  });

  it("resolves a valid, distinct address directly (no registry lookup)", () => {
    const outcome = resolveRecipient(OTHER_ADDRESS, addressResolution(), CONNECTED_ADDRESS);
    assert.equal(outcome.status, "resolved");
    if (outcome.status === "resolved") {
      assert.equal(outcome.source, "address");
      assert.equal(outcome.result.valid, true);
      if (outcome.result.valid) {
        assert.equal(outcome.result.address, OTHER_ADDRESS);
      }
    }
  });

  it("passes through the zero-address rejection from validateRecipient", () => {
    const outcome = resolveRecipient(ZERO_ADDRESS, addressResolution(), CONNECTED_ADDRESS);
    assert.equal(outcome.status, "resolved");
    if (outcome.status === "resolved") {
      assert.equal(outcome.result.valid, false);
    }
  });

  it("blocks a self-transfer entered as a raw address", () => {
    const outcome = resolveRecipient(CONNECTED_ADDRESS, addressResolution(), CONNECTED_ADDRESS);
    assert.equal(outcome.status, "resolved");
    if (outcome.status === "resolved") {
      assert.equal(outcome.result.valid, false);
    }
  });

  it("passes through a malformed address as invalid", () => {
    const outcome = resolveRecipient("not-an-address", addressResolution(), CONNECTED_ADDRESS);
    assert.equal(outcome.status, "resolved");
    if (outcome.status === "resolved") {
      assert.equal(outcome.result.valid, false);
    }
  });
});

describe("resolveRecipient - @username input", () => {
  it("reports invalid_username for a format that fails the on-chain rule", () => {
    const outcome = resolveRecipient(
      "@al",
      usernameResolution({ normalizedUsername: "al", isValidFormat: false }),
      CONNECTED_ADDRESS,
    );
    assert.equal(outcome.status, "invalid_username");
  });

  it("reports registry_unavailable when the registry isn't configured", () => {
    const outcome = resolveRecipient(
      "@alice",
      usernameResolution({ isRegistryConfigured: false }),
      CONNECTED_ADDRESS,
    );
    assert.equal(outcome.status, "registry_unavailable");
  });

  it("reports resolving while the on-chain read is in flight", () => {
    const outcome = resolveRecipient(
      "@alice",
      usernameResolution({ isResolving: true }),
      CONNECTED_ADDRESS,
    );
    assert.equal(outcome.status, "resolving");
  });

  it("reports not_found for an unregistered username, naming it in the error", () => {
    const outcome = resolveRecipient(
      "@nobody",
      usernameResolution({ normalizedUsername: "nobody", isNotFound: true }),
      CONNECTED_ADDRESS,
    );
    assert.equal(outcome.status, "not_found");
    if (outcome.status === "not_found") {
      assert.match(outcome.error, /nobody/);
    }
  });

  it("resolves a registered username to its owning address", () => {
    const outcome = resolveRecipient(
      "@alice",
      usernameResolution({ resolvedAddress: OTHER_ADDRESS }),
      CONNECTED_ADDRESS,
    );
    assert.equal(outcome.status, "resolved");
    if (outcome.status === "resolved") {
      assert.equal(outcome.source, "username");
      assert.equal(outcome.result.valid, true);
      if (outcome.result.valid) {
        assert.equal(outcome.result.address, OTHER_ADDRESS);
      }
    }
  });

  it("blocks a self-transfer discovered only after resolving the username", () => {
    const outcome = resolveRecipient(
      "@myself",
      usernameResolution({ normalizedUsername: "myself", resolvedAddress: CONNECTED_ADDRESS }),
      CONNECTED_ADDRESS,
    );
    assert.equal(outcome.status, "resolved");
    if (outcome.status === "resolved") {
      assert.equal(outcome.result.valid, false);
    }
  });
});

describe("getRecipientErrorMessage", () => {
  it("reports a required recipient for an empty field", () => {
    assert.equal(getRecipientErrorMessage({ status: "empty" }), "Recipient address is required.");
  });

  it("passes through username errors", () => {
    assert.equal(
      getRecipientErrorMessage({ status: "not_found", error: "@bob is not registered." }),
      "@bob is not registered.",
    );
    assert.equal(getRecipientErrorMessage({ status: "invalid_username", error: "bad" }), "bad");
    assert.equal(getRecipientErrorMessage({ status: "registry_unavailable", error: "off" }), "off");
  });

  it("passes through an invalid resolved recipient's error", () => {
    assert.equal(
      getRecipientErrorMessage({
        status: "resolved",
        source: "address",
        result: { valid: false, error: "Enter a valid EVM address." },
      }),
      "Enter a valid EVM address.",
    );
  });

  it("has no message while resolving or for a valid recipient", () => {
    assert.equal(getRecipientErrorMessage({ status: "resolving" }), undefined);
    assert.equal(
      getRecipientErrorMessage({
        status: "resolved",
        source: "address",
        result: { valid: true, address: OTHER_ADDRESS },
      }),
      undefined,
    );
  });
});
