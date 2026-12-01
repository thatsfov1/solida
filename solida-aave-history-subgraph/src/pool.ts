import { BigInt, Bytes } from "@graphprotocol/graph-ts"
import { Supply as SupplyEvent, Withdraw as WithdrawEvent } from "../generated/Pool/Pool"
import { AaveOperation } from "../generated/schema"

function operationId(txHash: Bytes, logIndex: BigInt): string {
  return txHash.toHexString() + "-" + logIndex.toString()
}

export function handleSupply(event: SupplyEvent): void {
  let entity = new AaveOperation(operationId(event.transaction.hash, event.logIndex))

  entity.operation = "supply"
  // onBehalfOf, not the msg.sender `user` param: onBehalfOf is who actually
  // receives the aToken position, which is what the frontend's per-user
  // history/net-principal calculation needs.
  entity.user = event.params.onBehalfOf
  entity.asset = event.params.reserve
  entity.amount = event.params.amount

  entity.timestamp = event.block.timestamp
  entity.txHash = event.transaction.hash
  entity.blockNumber = event.block.number
  entity.logIndex = event.logIndex

  entity.save()
}

export function handleWithdraw(event: WithdrawEvent): void {
  let entity = new AaveOperation(operationId(event.transaction.hash, event.logIndex))

  entity.operation = "withdraw"
  entity.user = event.params.user
  entity.asset = event.params.reserve
  entity.amount = event.params.amount

  entity.timestamp = event.block.timestamp
  entity.txHash = event.transaction.hash
  entity.blockNumber = event.block.number
  entity.logIndex = event.logIndex

  entity.save()
}
