import {z} from 'zod'

const version=z.int().nonnegative()
const at=z.iso.datetime({precision:0}).refine(value=>value.endsWith(':00Z'))
const note=z.string().trim().min(3).max(240)
export const command=z.union([
  z.strictObject({action:z.enum(['approve','decline','cancel','complete'])}),
  z.strictObject({action:z.literal('suggest'),version,at}),
  z.strictObject({action:z.literal('schedule'),version,at,note}),
  z.strictObject({action:z.literal('ready'),version}),
  z.strictObject({action:z.enum(['dispatch','progress']),version,at,note})
])

export async function releaseSlot(tx,saleId) {
  await tx.orderEvent.updateMany({where:{saleId,activeSlot:{not:null}},data:{activeSlot:null}})
}

export async function advance(tx,row,input,conflict) {
  const {action,version,at,note}=input
  const last=row.events[0]
  if ((last?.id ?? 0)!==version) conflict('Order changed. Refresh to see the latest update.')
  const collection=row.method==='Garage collection'
  const when=at && new Date(at)
  if (when && when<=new Date()) conflict('Choose a future time.')
  const data={stage:action,at:when,note,createdAt:new Date()}
  if (collection) {
    if (action==='suggest') {
      if (last && last.stage!=='approved') conflict('A collection time has already been requested or confirmed.')
    } else if (action==='schedule') {
      const activeSlot=when.toISOString()
      const booked=await tx.orderEvent.findUnique({where:{activeSlot}})
      if (booked && booked.saleId!==row.id) conflict('That collection time is already booked.')
      await releaseSlot(tx,row.id)
      data.activeSlot=activeSlot
    } else if (action!=='ready' || last?.stage!=='schedule') conflict('Confirm the collection appointment first.')
  } else {
    const moving=['dispatch','progress'].includes(last?.stage)
    if (action!==(moving?'progress':'dispatch')) conflict('Invalid delivery step.')
  }
  return tx.saleRequest.update({where:{id:row.id,status:'APPROVED'},data:{updatedAt:new Date(),events:{create:data}}})
}
