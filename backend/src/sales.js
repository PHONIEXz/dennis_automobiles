import {policyVersion} from './order-policy.js'
import {audit} from './activity.js'
import {command,advance,releaseSlot} from './fulfilment.js'
import {Router} from 'express'
import {createHash} from 'node:crypto'
import {z} from 'zod'
import {validateList} from './workflow-query.js'

const day = 86400000
const fields = {vehicleId:z.string().regex(/^[\w-]{1,100}$/),price:z.int().positive(),
  phone:z.string().trim().regex(/^(0|\+234)[789]\d{9}$/)}
const orderFields = {...fields,policyVersion:z.literal(policyVersion),
  intent:z.string().trim().min(15).max(600).refine(value=>value.split(/\s+/).length>=3),
  whatsappConsent:z.boolean().default(false)}
const reply=z.strictObject({action:z.literal('message'),body:z.string().trim().min(1).max(1000),
  version:z.int().nonnegative()})
const schemas = {
  orders:z.discriminatedUnion('method',[
    z.strictObject({...orderFields,method:z.literal('Garage collection')}),
    z.strictObject({...orderFields,method:z.literal('Home delivery'),state:z.enum(['Lagos','Ogun','Oyo']),address:z.string().trim().min(3).max(160)})
  ]),
  reservations:z.strictObject({...fields,days:z.int().min(1).max(30)})
}
const filter = z.strictObject({page:z.string().regex(/^[1-9]\d{0,4}$/).transform(Number).default(1),
  status:z.enum(['PENDING','APPROVED','DECLINED','CANCELLED','EXPIRED','COMPLETED','CONVERTED']).optional()})
const present = ({customerId,price,...row})=>({...row,price:Number(price)})
const fail = (res,status,error)=>res.status(status).json({error})
const conflict = message=>{throw Object.assign(Error(message),{saleConflict:true})}
const check = result=>{if (!result.count) conflict('Availability changed. Refresh and try again.')}

export async function eligible(db,customerId) {
  return Boolean(await db.priorPurchase.findUnique({where:{customerId}}) ||
    await db.saleRequest.findFirst({where:{customerId,kind:'orders',status:'COMPLETED'},select:{id:true}}))
}

// Release only the vehicle still locked by the expired record, in one transaction.
export async function expire(db,now=new Date()) {
  const where = {status:'APPROVED',expiresAt:{lte:now},kind:'reservations'}
  if (!await db.saleRequest.findFirst({where,select:{id:true}})) return
  await db.$transaction(async tx=>{
    await tx.vehicle.updateMany({where:{status:'RESERVED',sales:{some:where}},data:{status:'AVAILABLE'}})
    await tx.saleRequest.updateMany({where,data:{status:'EXPIRED'}})
  })
}

async function transaction(db,res,work) {
  try { return res.json(present(await db.$transaction(work))) }
  catch(e) {
    if (e.saleConflict) return fail(res,409,e.message)
    if (['P2002','P2034','P2025'].includes(e.code)) return fail(res,409,'Request changed. Please refresh.')
    throw e
  }
}

export function sales(db,access,ownerOnly,kind) {
  const api = Router()
  const hold = kind==='reservations'
  api.use(access)
  api.use(async (_req,res,next)=>{
    const {role,customerId} = res.locals.session
    if (!res.locals.owner && (role!=='customer'||!customerId)) return fail(res,403,'Customer required')
    res.locals.scope = res.locals.owner ? {kind} : {kind,customerId}
    await expire(db)
    next()
  })
  api.get('/',validateList(filter,ownerOnly),async (_req,res)=>{
    const {page,status} = res.locals.list
    const rows = await db.saleRequest.findMany({where:{...res.locals.scope,status},
      include:{messages:hold?false:{select:{id:true,author:true,createdAt:true},orderBy:{id:'desc'},take:1},
        events:{orderBy:{id:"desc"}},customer:res.locals.owner?{select:{name:true,email:true}}:false},
      orderBy:[{updatedAt:'desc'},{id:'asc'}],skip:(page-1)*20,take:21})
    res.json({items:rows.slice(0,20).map(present),page,hasMore:rows.length>20})
  })
  if (!hold) api.get('/:id/messages',async (req,res)=>{
    const cursor=z.strictObject({before:z.coerce.number().int().positive().optional()}).safeParse({before:new URL(req.url,'https://localhost').searchParams.get('before') ?? undefined})
    if (!cursor.success) return fail(res,400,'Invalid message cursor.')
    const before=cursor.data.before
    const sale=await db.saleRequest.findFirst({where:{...res.locals.scope,id:req.params.id},
      select:{status:true,messages:{where:before?{id:{lt:before}}:{},orderBy:{id:'desc'},take:31}}})
    if (!sale) return fail(res,404,'Order unavailable.')
    res.json({status:sale.status,items:sale.messages.slice(0,30).reverse(),hasMore:sale.messages.length>30})
  })
  if (!hold && !ownerOnly) api.get('/:id/confirmation',async (req,res)=>{
    if (res.locals.owner) return fail(res,403,'Customer required')
    const row=await db.saleRequest.findFirst({where:{...res.locals.scope,id:req.params.id,
      status:{in:['APPROVED','COMPLETED']},approvedAt:{not:null}},
      include:{customer:{select:{name:true}},events:{orderBy:{id:'desc'}}}})
    if (!row) return fail(res,404,'Confirmation unavailable.')
    const {confirmation}=await import('./confirmation.js')
    const pdf=await confirmation(row)
    res.attachment('Dennis-order-'+row.id.slice(0,10).toUpperCase()+'.pdf').send(pdf)
  })
  api.post('/',async (req,res)=>{
    const {customerId} = res.locals.scope
    if (!customerId) return fail(res,403,'Customer required')
    const input = schemas[kind].safeParse(req.body)
    const key = z.uuid().safeParse(req.get('Idempotency-Key'))
    if (!hold && !input.success) return fail(res,400,'Check your details, describe your next step and accept the current terms and privacy policy.')
    if (!input.success || !key.success) return fail(res,400,'Check your details and try again.')
    const id = createHash('sha256').update(JSON.stringify([customerId,kind,key.data])).digest('hex')
    const {vehicleId,price,...data} = input.data
    return transaction(db,res,async tx=>{
      const prior = await tx.saleRequest.findUnique({where:{id}})
      if (prior) {
        if (Object.entries(input.data).some(([k,v])=>present(prior)[k]!==v)) conflict('Retry details changed.')
        return prior
      }
      const car = await tx.vehicle.findFirst({where:{id:vehicleId,collections:{not:null},priceNaira:BigInt(price)}})
      if (!car || (car.status!=='AVAILABLE' && !(car.status==='RESERVED' && !hold &&
        await ownHold(tx,vehicleId,customerId)))) conflict('Vehicle unavailable or price changed.')
      const where = {kind,customerId,vehicleId}
      if (await tx.saleRequest.findFirst({where:{...where,status:'PENDING'}})) conflict('You already have a pending request for this car.')
      if (!hold && await tx.saleRequest.count({where:{customerId,kind,createdAt:{gte:new Date(Date.now()-3600000)}}})>=5)
        conflict('You have sent five orders this hour. Follow up in Orders or try again later.')
      return tx.saleRequest.create({data:{id,...where,...data,acceptedAt:hold?null:new Date(),price:car.priceNaira,title:[car.year,car.make,car.model].join(' ')}})
    })
  })
  api.patch('/:id',async (req,res)=>{
    if (!hold && req.body?.action==='message') {
      const parsed=reply.safeParse(req.body)
      if (!parsed.success) return fail(res,400,'Enter a message of up to 1,000 characters.')
      const {version,body}=parsed.data
      const author=res.locals.owner?'Dealership':'Buyer'
      return transaction(db,res,async tx=>{
        const sale=await tx.saleRequest.findFirst({where:{...res.locals.scope,id:req.params.id},
          select:{id:true,status:true,messages:{orderBy:{id:'desc'},take:1,select:{id:true}}}})
        if (!sale || !['PENDING','APPROVED'].includes(sale.status)) conflict('This conversation is unavailable or closed.')
        if ((sale.messages[0]?.id ?? 0)!==version) conflict('A newer reply arrived. Refresh the conversation before sending.')
        const {id,status}=sale
        const recent=await tx.orderMessage.count({where:{saleId:id,author,createdAt:{gte:new Date(Date.now()-60000)}}})
        if (recent>=8) conflict('Please wait a minute before sending more messages.')
        if (res.locals.owner) await audit(tx,'Orders','Replied to buyer',id)
        return tx.saleRequest.update({where:{id,status},data:{updatedAt:new Date(),messages:{create:{body,author}}}})
      })
    }
    const input = command.safeParse(req.body)
    if (!input.success) return fail(res,400,'Invalid action')
    const {action} = input.data
    if (res.locals.owner && action==='suggest') return fail(res,403,'Customer required')
    if (!res.locals.owner && !['suggest','cancel'].includes(action)) return fail(res,403,'Owner access required')
    return transaction(db,res,async tx=>{
      const row = await tx.saleRequest.findFirst({where:{id:req.params.id,...res.locals.scope},include:{events:{orderBy:{id:"desc"},take:1}}})
      if (!row) conflict('Request unavailable.')
      const {id,status,vehicleId,customerId,price} = row
      if (res.locals.owner) await audit(tx,hold?'Reservations':'Orders',action,id)
      const now = new Date()
      const update = data=>tx.saleRequest.update({where:{id,status},data})
      if (status==='PENDING') {
        if (action==='cancel' || action==='decline') return update({status:action==='cancel'?'CANCELLED':'DECLINED'})
        if (action!=='approve') conflict('Approval required.')
        const previous = !hold && await ownHold(tx,vehicleId,customerId)
        if (previous) await tx.saleRequest.update({where:{id:previous.id,status:'APPROVED'},data:{status:'CONVERTED'}})
        check(await tx.vehicle.updateMany({where:{id:vehicleId,status:previous?'RESERVED':'AVAILABLE',priceNaira:price,collections:{not:null}},
          data:{status:'RESERVED',updatedAt:now}}))
        const result = await update({status:'APPROVED',approvedAt:now,events:hold?undefined:{create:{stage:'approved',createdAt:now}},expiresAt:hold?new Date(+now+row.days*day):null})
        await tx.saleRequest.updateMany({where:{vehicleId,status:'PENDING'},data:{status:'DECLINED'}})
        return result
      }
      if (status!=='APPROVED' || (row.expiresAt && row.expiresAt<=now)) conflict('This request is no longer active.')
      if (!hold && input.data.version!==undefined) return advance(tx,row,input.data,conflict)
      const complete = !hold && action==='complete'
      if (!complete && action!=='cancel') conflict('Action unavailable.')
      if (!res.locals.owner && !hold) conflict('Contact the dealership to cancel an approved order.')
      const collection=row.method==='Garage collection'
      if (complete && !(collection?['ready']:['dispatch','progress']).includes(row.events[0]?.stage))
        conflict('Mark the vehicle ready for collection or dispatch it before handover.')
      if (!hold) await releaseSlot(tx,id)
      check(await tx.vehicle.updateMany({where:{id:vehicleId,status:'RESERVED'},data:{status:complete?'SOLD':'AVAILABLE'}}))
      return update({status:complete?'COMPLETED':'CANCELLED',events:hold?undefined:{
        create:{stage:complete?(collection?'collected':'delivered'):'cancelled',createdAt:now}}})
    })
  })
  return api
}

function ownHold(tx,vehicleId,customerId) {
  return tx.saleRequest.findFirst({where:{kind:'reservations',vehicleId,customerId,status:'APPROVED',expiresAt:{gt:new Date()}}})
}
