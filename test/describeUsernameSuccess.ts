import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { describeUsernameSuccess } from "../src/utils/describeUsernameSuccess.ts";

describe("describeUsernameSuccess", () => {
  it("register names the new username and what it enables", () => {
    const m = describeUsernameSuccess({ action: "register", previous: undefined, next: "alice" });
    assert.equal(m.title, "Username @alice registered");
    assert.match(m.description, /typing @alice on the Transfer page/);
    assert.match(m.description, /change or release/);
  });

  it("change says from which username to which", () => {
    const m = describeUsernameSuccess({ action: "change", previous: "alice", next: "bob" });
    assert.equal(m.title, "Username changed from @alice to @bob");
    assert.match(m.description, /Transfers to @bob now reach this wallet/);
    assert.match(m.description, /@alice is free again/);
  });

  it("release says the username is free and what remains", () => {
    const m = describeUsernameSuccess({ action: "release", previous: "alice", next: undefined });
    assert.equal(m.title, "Username @alice released");
    assert.match(m.description, /@alice is free for anyone to register/);
    assert.match(m.description, /register a new one/);
  });

  it("falls back to generic wording when usernames are unknown", () => {
    assert.equal(
      describeUsernameSuccess({ action: "change", previous: undefined, next: undefined }).title,
      "Username changed from your old username to your new username",
    );
    assert.equal(
      describeUsernameSuccess({ action: "register", previous: undefined, next: undefined }).title,
      "Username registered",
    );
  });
});
