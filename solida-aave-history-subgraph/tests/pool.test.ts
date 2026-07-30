import { assert, describe, test, clearStore, afterAll } from "matchstick-as/assembly/index"
import { Address, BigInt } from "@graphprotocol/graph-ts"
import { handleSupply, handleWithdraw } from "../src/pool"
import { createSupplyEvent, createWithdrawEvent } from "./pool-utils"

const RESERVE = "0x94a9d9ac8a22534e3faca9f4e7f2e2cf85d5e4c8" // USDC
const USER = "0xa16081f360e3847006db660bae1c6d1b2e17ec2a" // default mock event address

describe("handleSupply", () => {
  afterAll(() => {
    clearStore()
  })

  test("stores an AaveOperation keyed by onBehalfOf, not the msg.sender user", () => {
    let reserve = Address.fromString(RESERVE)
    let sender = Address.fromString(USER)
    let onBehalfOf = Address.fromString("0x0000000000000000000000000000000000000002")
    let amount = BigInt.fromI32(1000)

    let event = createSupplyEvent(reserve, sender, onBehalfOf, 0, amount)
    handleSupply(event)

    let id = event.transaction.hash.toHexString() + "-" + event.logIndex.toString()

    assert.entityCount("AaveOperation", 1)
    assert.fieldEquals("AaveOperation", id, "operation", "supply")
    assert.fieldEquals("AaveOperation", id, "user", onBehalfOf.toHexString())
    assert.fieldEquals("AaveOperation", id, "asset", reserve.toHexString())
    assert.fieldEquals("AaveOperation", id, "amount", "1000")
  })
})

describe("handleWithdraw", () => {
  afterAll(() => {
    clearStore()
  })

  test("stores an AaveOperation keyed by the event's user", () => {
    let reserve = Address.fromString(RESERVE)
    let user = Address.fromString(USER)
    let to = Address.fromString("0x0000000000000000000000000000000000000003")
    let amount = BigInt.fromI32(500)

    let event = createWithdrawEvent(reserve, user, to, amount)
    handleWithdraw(event)

    let id = event.transaction.hash.toHexString() + "-" + event.logIndex.toString()

    assert.entityCount("AaveOperation", 1)
    assert.fieldEquals("AaveOperation", id, "operation", "withdraw")
    assert.fieldEquals("AaveOperation", id, "user", user.toHexString())
    assert.fieldEquals("AaveOperation", id, "asset", reserve.toHexString())
    assert.fieldEquals("AaveOperation", id, "amount", "500")
  })
})
