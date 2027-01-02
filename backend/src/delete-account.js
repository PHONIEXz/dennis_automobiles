import {z} from 'zod'
import {randomBytes,createHash} from 'node:crypto'
import {expire} from './sales.js'

// A shared non-login record preserves completed order values and handover dates.
export const archiveId='removed-customers'
const confirmation=z.strictObject({code:z.string().trim().regex(/^[a-f0-9]{64}$/),confirm:z.literal('DELETE')})
const invalid=res=>res.status(400).json({error:'Use the latest deletion code in the session that requested it and type DELETE.'})
const fingerprint=(session,code)=>createHash('sha256').update('delete:'+session+':'+code).digest('hex')

async function blocked(db,customerId) {
  if (await db.saleRequest.findFirst({where:{customerId,status:{in:['PENDING','APPROVED']}},select:{id:true}}))
    return 'Cancel pending requests and release reservations first. Contact support for an approved order.'
  if (await db.inspection.findFirst({where:{customerId,cancelledAt:null,preferredAt:{gt:new Date()}},select:{id:true}}))
    return 'Cancel upcoming inspections before deleting your account.'
}

export function deletion(api,db,deliver,throttle) {
  api.post('/deletion-code',throttle(3),async (_req,res)=>{
    const {customerId,role,digest}=res.locals.session
    if (role!=='customer'||!customerId) return res.sendStatus(403)
    if (!deliver) return res.status(503).json({error:'Email unavailable.'})
    await expire(db)
    const error=await blocked(db,customerId)
    if (error) return res.status(409).json({error})
    const {email}=await db.customer.findUniqueOrThrow({where:{id:customerId}})
    const code=randomBytes(32).toString('hex')
    const key=fingerprint(digest,code)
    const purpose='delete'
    await db.$transaction(async tx=>{
      await tx.emailCode.deleteMany({where:{email,purpose}})
      await tx.emailCode.create({data:{email,purpose,digest:key,expiresAt:new Date(Date.now()+900000)}})
    })
    try {await deliver({email,code,purpose})}
    catch {
      await db.emailCode.deleteMany({where:{digest:key}})
      return res.status(503).json({error:'Unable to send the deletion code. Try again later.'})
    }
    res.sendStatus(204)
  })
  api.post('/delete-account',throttle(6),async (req,res)=>{
    const {customerId,role,digest}=res.locals.session
    const input=confirmation.safeParse(req.body)
    if (role!=='customer' || !customerId || !input.success) return invalid(res)
    const key=fingerprint(digest,input.data.code)
    const result=await db.$transaction(async tx=>{
      const current=await tx.loginSession.findFirst({where:{customerId,digest,expiresAt:{gt:new Date()}},
        select:{customer:{select:{email:true}}}})
      if (!current) return false
      const email=current.customer.email
      const error=await blocked(tx,customerId)
      if (error) return {error}
      const used=await tx.emailCode.deleteMany({where:{digest:key,email,purpose:'delete',expiresAt:{gt:new Date()}}})
      if (!used.count) return false
      await tx.emailCode.deleteMany({where:{email}})
      const where={customerId}
      await tx.inspection.deleteMany({where})
      await tx.proposal.deleteMany({where})
      await tx.requestEvent.deleteMany({where:{request:where}})
      await tx.vehicleRequest.deleteMany({where})
      await tx.enquiry.deleteMany({where})
      await tx.ticket.deleteMany({where})
      await tx.saleRequest.deleteMany({where:{customerId,status:{not:'COMPLETED'}}})
      const sales=await tx.saleRequest.findMany({where,select:{id:true,updatedAt:true}})
      if (sales.length) {
        await tx.customer.upsert({where:{id:archiveId},create:{id:archiveId,email:'',name:'Deleted customer'},update:{}})
        await tx.orderEvent.deleteMany({where:{sale:where}})
        await tx.orderMessage.deleteMany({where:{sale:where}})
        for (const {id,updatedAt} of sales) await tx.saleRequest.update({where:{id},
          data:{customerId:archiveId,intent:null,acceptedAt:null,policyVersion:null,whatsappConsent:false,phone:'',address:null,state:null,updatedAt}})
      }
      // Foreign keys cascade to sessions, profile, favourites, eligibility and recent views.
      await tx.customer.delete({where:{id:customerId}})
      return true
    })
    if (!result) return invalid(res)
    if (result.error) return res.status(409).json(result)
    res.clearCookie('__Host-dennis',{httpOnly:true,secure:true,sameSite:'lax',path:'/'})
    res.sendStatus(204)
  })
}
