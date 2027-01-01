import {audit} from './activity.js'

// Called only inside an owner transaction. Retries must not duplicate audit entries.
export async function verifyPurchase(tx,customerId,verified) {
  const customer=await tx.customer.findUnique({where:{id:customerId},select:{id:true}})
  if (!customer) return false
  const change=verified
    ? await tx.$executeRaw`INSERT INTO "PriorPurchase" ("customerId","verifiedAt") VALUES (${customerId},CURRENT_TIMESTAMP) ON CONFLICT("customerId") DO NOTHING`
    : await tx.$executeRaw`DELETE FROM "PriorPurchase" WHERE "customerId"=${customerId}`
  if (change) await audit(tx,'Customers',verified?'Verified previous purchase':'Removed purchase verification',customerId)
  return true
}
