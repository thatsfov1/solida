import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isWrongNetwork } from "../src/utils/networkGuard.ts";

const SEPOLIA = 11155111;
const POLYGON = 137;

describe("isWrongNetwork", () => {
  it("is false while disconnected, regardless of chainId", () => {
    assert.equal(isWrongNetwork(false, undefined, SEPOLIA), false);
    assert.equal(isWrongNetwork(false, POLYGON, SEPOLIA), false);
  });

  it("is false when connected to the required chain", () => {
    assert.equal(isWrongNetwork(true, SEPOLIA, SEPOLIA), false);
  });

  it("is true when connected to a different chain", () => {
    assert.equal(isWrongNetwork(true, POLYGON, SEPOLIA), true);
  });

  it("is true when connected but chainId hasn't resolved yet", () => {
    assert.equal(isWrongNetwork(true, undefined, SEPOLIA), true);
  });
});
