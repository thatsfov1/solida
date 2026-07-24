import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { normalizeEtherscanTransfer } from "../src/services/etherscanNormalize.ts";
import type { EtherscanTransfer } from "../src/services/etherscan.ts";

const CONNECTED_ADDRESS = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8" as const;
const OTHER_ADDRESS_LOWERCASE = "0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc";
const USDC_ADDRESS = "0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8";

function makeRow(overrides: Partial<EtherscanTransfer> = {}): EtherscanTransfer {
  return {
    hash: "0xabc123",
    from: CONNECTED_ADDRESS,
    to: OTHER_ADDRESS_LOWERCASE,
    value: "1000000",
    tokenName: "USD Coin (Aave Sepolia testnet)",
    tokenSymbol: "USDC",
    tokenDecimal: "6",
    timeStamp: "1700000000",
    blockNumber: "123456",
    contractAddress: USDC_ADDRESS,
    transactionIndex: "2",
    ...overrides,
  };
}

describe("normalizeEtherscanTransfer", () => {
  it("classifies a transfer sent by the connected address as outgoing", () => {
    const tx = normalizeEtherscanTransfer(makeRow(), CONNECTED_ADDRESS);
    assert.equal(tx.operation, "outgoing");
    assert.equal(tx.category, "transfer");
  });

  it("classifies a transfer received by the connected address as incoming", () => {
    const row = makeRow({ from: OTHER_ADDRESS_LOWERCASE, to: CONNECTED_ADDRESS });
    const tx = normalizeEtherscanTransfer(row, CONNECTED_ADDRESS);
    assert.equal(tx.operation, "incoming");
  });

  it("classifies case-insensitively (checksum vs lowercase from Etherscan)", () => {
    const row = makeRow({ from: CONNECTED_ADDRESS.toLowerCase(), to: OTHER_ADDRESS_LOWERCASE });
    const tx = normalizeEtherscanTransfer(row, CONNECTED_ADDRESS);
    assert.equal(tx.operation, "outgoing");
  });

  it("sets the counterparty to the other party, not the connected address", () => {
    const outgoing = normalizeEtherscanTransfer(makeRow(), CONNECTED_ADDRESS);
    assert.equal(outgoing.counterparty?.toLowerCase(), OTHER_ADDRESS_LOWERCASE);

    const incoming = normalizeEtherscanTransfer(
      makeRow({ from: OTHER_ADDRESS_LOWERCASE, to: CONNECTED_ADDRESS }),
      CONNECTED_ADDRESS,
    );
    assert.equal(incoming.counterparty?.toLowerCase(), OTHER_ADDRESS_LOWERCASE);
  });

  it("uses the row's own token decimals rather than a hardcoded value", () => {
    const usdc = normalizeEtherscanTransfer(makeRow({ tokenDecimal: "6" }), CONNECTED_ADDRESS);
    assert.equal(usdc.amountDecimals, 6);

    const dai = normalizeEtherscanTransfer(makeRow({ tokenDecimal: "18" }), CONNECTED_ADDRESS);
    assert.equal(dai.amountDecimals, 18);
  });

  it("preserves the raw amount as a bigint, not a float", () => {
    const tx = normalizeEtherscanTransfer(makeRow({ value: "123456789012345678" }), CONNECTED_ADDRESS);
    assert.equal(tx.amountRaw, 123456789012345678n);
    assert.equal(typeof tx.amountRaw, "bigint");
  });

  it("builds a distinct id for two transfers sharing the same tx hash", () => {
    const first = normalizeEtherscanTransfer(
      makeRow({ hash: "0xshared", contractAddress: USDC_ADDRESS, value: "1000000" }),
      CONNECTED_ADDRESS,
    );
    const second = normalizeEtherscanTransfer(
      makeRow({ hash: "0xshared", contractAddress: "0xaA8E23Fb1079EA71e0a56F48a2aA51851D8433D0", value: "2000000" }),
      CONNECTED_ADDRESS,
    );
    assert.notEqual(first.id, second.id);
  });

  it("produces a Sepolia explorer link for the tx hash", () => {
    const tx = normalizeEtherscanTransfer(makeRow({ hash: "0xdeadbeef" }), CONNECTED_ADDRESS);
    assert.equal(tx.explorerUrl, "https://sepolia.etherscan.io/tx/0xdeadbeef");
  });
});
