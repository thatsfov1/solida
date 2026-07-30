import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { describeAaveErrorCode } from "../src/utils/describeContractError.ts";

describe("describeAaveErrorCode", () => {
  it("maps '51' to a friendly supply-cap-exceeded message", () => {
    const message = describeAaveErrorCode("51");
    assert.ok(message);
    assert.match(message, /supply cap/i);
  });

  it("maps the reserve-state codes used by validateSupply/validateWithdraw", () => {
    assert.match(describeAaveErrorCode("27") ?? "", /inactive/i);
    assert.match(describeAaveErrorCode("28") ?? "", /frozen/i);
    assert.match(describeAaveErrorCode("29") ?? "", /paused/i);
    assert.match(describeAaveErrorCode("32") ?? "", /balance/i);
    assert.match(describeAaveErrorCode("26") ?? "", /amount/i);
  });

  it("is undefined for an unmapped code, so callers can fall back to the raw code", () => {
    assert.equal(describeAaveErrorCode("999"), undefined);
  });
});
