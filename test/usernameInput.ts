import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  isValidUsernameFormat,
  normalizeUsernameInput,
  parseRecipientInput,
} from "../src/utils/usernameInput.ts";

describe("isValidUsernameFormat", () => {
  it("accepts a plain lowercase username", () => {
    assert.equal(isValidUsernameFormat("alice"), true);
  });

  it("accepts digits and underscores", () => {
    assert.equal(isValidUsernameFormat("alice_92"), true);
  });

  it("accepts the minimum length boundary", () => {
    assert.equal(isValidUsernameFormat("abc"), true);
  });

  it("accepts the maximum length boundary", () => {
    assert.equal(isValidUsernameFormat("a".repeat(20)), true);
  });

  it("rejects a username shorter than the minimum length", () => {
    assert.equal(isValidUsernameFormat("ab"), false);
  });

  it("rejects a username longer than the maximum length", () => {
    assert.equal(isValidUsernameFormat("a".repeat(21)), false);
  });

  it("rejects uppercase letters", () => {
    assert.equal(isValidUsernameFormat("Alice"), false);
  });

  it("rejects a leading at-sign", () => {
    assert.equal(isValidUsernameFormat("@alice"), false);
  });

  it("rejects whitespace", () => {
    assert.equal(isValidUsernameFormat("al ice"), false);
  });

  it("rejects dots and hyphens", () => {
    assert.equal(isValidUsernameFormat("al.ice"), false);
    assert.equal(isValidUsernameFormat("al-ice"), false);
  });

  it("rejects an empty string", () => {
    assert.equal(isValidUsernameFormat(""), false);
  });
});

describe("normalizeUsernameInput", () => {
  it("strips a leading at-sign", () => {
    assert.equal(normalizeUsernameInput("@alice"), "alice");
  });

  it("trims surrounding whitespace", () => {
    assert.equal(normalizeUsernameInput("  alice  "), "alice");
  });

  it("trims whitespace remaining after stripping the at-sign", () => {
    assert.equal(normalizeUsernameInput("@ alice "), "alice");
  });

  it("leaves an already-normalized username untouched", () => {
    assert.equal(normalizeUsernameInput("alice"), "alice");
  });
});

describe("parseRecipientInput", () => {
  it("treats an empty (or whitespace-only) string as empty", () => {
    assert.deepEqual(parseRecipientInput(""), { kind: "empty" });
    assert.deepEqual(parseRecipientInput("   "), { kind: "empty" });
  });

  it("treats a leading at-sign as a username, regardless of format validity", () => {
    assert.deepEqual(parseRecipientInput("@alice"), { kind: "username", username: "alice" });
    assert.deepEqual(parseRecipientInput("@AL"), { kind: "username", username: "AL" });
  });

  it("treats anything else as an address candidate", () => {
    assert.deepEqual(parseRecipientInput("0x70997970C51812dc3A010C7d01b50e0d17dc79C8"), {
      kind: "address",
    });
    assert.deepEqual(parseRecipientInput("not-an-address"), { kind: "address" });
  });
});
