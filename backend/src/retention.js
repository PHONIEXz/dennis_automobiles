// Operator-only. Always use a fixed, reviewed cutoff for both runs.
export async function retention(db,date,apply=false) {
  const lt=new Date(date+'T00:00:00Z')
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(+lt) ||
      lt.toISOString().slice(0,10)!==date || +lt>=Date.now())
    throw Error('Expected a past UTC cutoff YYYY-MM-DD')
  return db.$transaction(async tx=>{
    const filters={
      enquiry:{resolvedAt:{lt}},
      ticket:{status:'RESOLVED',updatedAt:{lt}},
      inspection:{preferredAt:{lt},createdAt:{lt},cancelledAt:{lt}},
      vehicleRequest:{status:'CLOSED',updatedAt:{lt},proposals:{none:{inspections:{some:{}}}}}
    }
    const counts={}
    for (const [model,where] of Object.entries(filters)) counts[model]=await tx[model].count({where})
    if (apply===true) {
      const request=filters.vehicleRequest
      await tx.requestEvent.deleteMany({where:{request}})
      await tx.proposal.deleteMany({where:{request}})
      for (const [model,where] of Object.entries(filters).reverse()) {
        const {count}=await tx[model].deleteMany({where})
        if (count!==counts[model]) throw Error('Retention scope changed')
      }
    }
    return counts
  })
}
