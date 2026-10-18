import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { describeSubgraphError } from "../src/utils/describeSubgraphError.ts";

function serverError(statusCode: number, bodyText: string): Error {
  return Object.assign(new Error(`Response not successful: Received status code ${statusCode}`), {
    statusCode,
    bodyText,
  });
}

describe("describeSubgraphError", () => {
  it("surfaces the reason from a JSON error body", () => {
    const error = serverError(409, JSON.stringify({ errors: [{ message: "Studio endpoint is unavailable." }] }));
    assert.equal(
      describeSubgraphError(error),
      "Subgraph request failed (409): Studio endpoint is unavailable.",
    );
  });

  it("falls back to the status code when the body is not JSON", () => {
    assert.equal(describeSubgraphError(serverError(502, "<html>Bad gateway</html>")), "Subgraph request failed (502).");
  });

  it("falls back to the status code when the body has no error message", () => {
    assert.equal(describeSubgraphError(serverError(500, "{}")), "Subgraph request failed (500).");
  });

  it("keeps the message of an error without a status code", () => {
    assert.equal(describeSubgraphError(new Error("Failed to fetch")), "Failed to fetch");
  });

  it("is undefined when there is no error", () => {
    assert.equal(describeSubgraphError(undefined), undefined);
  });
});
