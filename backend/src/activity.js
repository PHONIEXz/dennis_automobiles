// Call inside the transaction that performs the change. Never log raw requests.
export function audit(tx,area,action,reference) {
  return tx.ownerActivity.create({data:{area,action,reference}})
}
