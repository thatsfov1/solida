import { newMockEvent } from "matchstick-as"
import { ethereum, Address, BigInt } from "@graphprotocol/graph-ts"
import { Supply, Withdraw } from "../generated/Pool/Pool"

export function createSupplyEvent(
  reserve: Address,
  user: Address,
  onBehalfOf: Address,
  referralCode: i32,
  amount: BigInt
): Supply {
  let supplyEvent = changetype<Supply>(newMockEvent())

  supplyEvent.parameters = new Array()

  supplyEvent.parameters.push(new ethereum.EventParam("reserve", ethereum.Value.fromAddress(reserve)))
  supplyEvent.parameters.push(new ethereum.EventParam("user", ethereum.Value.fromAddress(user)))
  supplyEvent.parameters.push(new ethereum.EventParam("onBehalfOf", ethereum.Value.fromAddress(onBehalfOf)))
  supplyEvent.parameters.push(
    new ethereum.EventParam("referralCode", ethereum.Value.fromUnsignedBigInt(BigInt.fromI32(referralCode)))
  )
  supplyEvent.parameters.push(new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount)))

  return supplyEvent
}

export function createWithdrawEvent(reserve: Address, user: Address, to: Address, amount: BigInt): Withdraw {
  let withdrawEvent = changetype<Withdraw>(newMockEvent())

  withdrawEvent.parameters = new Array()

  withdrawEvent.parameters.push(new ethereum.EventParam("reserve", ethereum.Value.fromAddress(reserve)))
  withdrawEvent.parameters.push(new ethereum.EventParam("user", ethereum.Value.fromAddress(user)))
  withdrawEvent.parameters.push(new ethereum.EventParam("to", ethereum.Value.fromAddress(to)))
  withdrawEvent.parameters.push(new ethereum.EventParam("amount", ethereum.Value.fromUnsignedBigInt(amount)))

  return withdrawEvent
}
