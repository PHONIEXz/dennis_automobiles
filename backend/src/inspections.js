import {audit} from './activity.js'
import { validateList } from './workflow-query.js'
import { createHash } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'

const identifier = z.string().trim().min(1).max(100)
const booking = z.strictObject({
  vehicleId:identifier, requestId:identifier.nullish().default(null),
  date:z.iso.date(), time:z.enum(['Morning','Afternoon']),
  area:z.string().trim().max(70).regex(/[\p{L}\p{N}]/u),
  channel:z.enum(['WhatsApp','Phone call','Email'])
})
const paging = z.strictObject({
  status:z.enum(['REQUESTED','CONFIRMED','CANCELLED']).optional(),
  page:z.string().regex(/^[1-9]\d{0,4}$/).transform(Number).default(1)})
const change = z.strictObject({action:z.enum(['confirm','cancel'])})
const hour = 3600000
const watDate = ms=>new Date(ms+hour).toISOString().slice(0,10)
const fail = (res,code,error)=>res.status(code).json({error})
const missing = res=>fail(res,404,'Inspection not found')
const forbidden = res=>fail(res,403,'Action unavailable for this account')

function present({customerId,...row},owner) {
  return {...row,...(owner ? {customerId} : {}),
    date:watDate(row.preferredAt.getTime()),
    time:row.preferredAt.getUTCHours()<11 ? 'Morning' : 'Afternoon',
    status:row.cancelledAt ? 'CANCELLED' : row.confirmedAt ? 'CONFIRMED' : 'REQUESTED'}
}

async function currentProposal(tx,where) {
  const proposal = await tx.proposal.findFirst({where:{...where,request:{status:'MATCHED'}}})
  if (!proposal) return false
  const newer = await tx.requestEvent.findFirst({where:{
    requestId:where.requestId,status:'SOURCING',createdAt:{gt:proposal.createdAt}
  }})
  return !newer
}

export function inspections(db,access,ownerOnly) {
  const api = Router()
  api.get('/',validateList(paging,ownerOnly))
  api.use(access)
  api.use((_req,res,next)=>{
    const {role,customerId} = res.locals.session
    if (!res.locals.owner && (role!=='customer' || !customerId)) return forbidden(res)
    res.locals.scope = res.locals.owner ? {} : {customerId}
    next()
  })
  api.get('/',async (req,res)=>{
    const {page,status} = res.locals.list
    const where = {...res.locals.scope}
    if (status) where.cancelledAt = status==='CANCELLED' ? {not:null} : null
    if (status && status!=='CANCELLED') where.confirmedAt = status==='CONFIRMED' ? {not:null} : null
    const rows = await db.inspection.findMany({where,
      include:res.locals.owner ? {customer:{select:{name:true,email:true}}} : undefined,
      orderBy:[{createdAt:'desc'},{id:'asc'}],skip:(page-1)*20,take:21})
    res.json({page,hasMore:rows.length>20,items:rows.slice(0,20).map(row=>present(row,res.locals.owner))})
  })
  api.get('/:id',async (req,res)=>{
    const row = await db.inspection.findFirst({where:{id:req.params.id,...res.locals.scope}})
    if (!row) return missing(res)
    res.json(present(row,res.locals.owner))
  })
  api.post('/',async (req,res)=>{
    if (res.locals.owner) return forbidden(res)
    const body = booking.safeParse(req.body)
    const key = z.uuid().safeParse(req.get('Idempotency-Key'))
    if (!key.success || !body.success) return fail(res,400,'Check booking details and UUID Idempotency-Key')
    const {customerId} = res.locals.scope
    const {vehicleId,requestId,date,time,area,channel} = body.data
    // Stable customer-scoped primary key keeps retries durable without storing the raw UUID.
    const id = createHash('sha256').update(JSON.stringify([customerId,key.data.toLowerCase()])).digest('hex')
    const preferredAt = new Date(date+(time==='Morning' ? 'T09:00:00+01:00' : 'T14:00:00+01:00'))
    const result = await db.$transaction(async tx=>{
      const old = await tx.inspection.findUnique({where:{id}})
      if (old) {
        if (old.customerId!==customerId || old.vehicleId!==vehicleId || old.requestId!==requestId ||
            old.area!==area || old.channel!==channel || +old.preferredAt!==+preferredAt)
          return [409,'Key already used for another booking']
        return [200,old]
      }
      if (date<=watDate(Date.now())) return [400,'Choose a future date in Nigeria']
      const count = await tx.inspection.count({where:{customerId,createdAt:{gte:new Date(Date.now()-hour)}}})
      if (count>=5) return [429,'Too many bookings this hour']
      const vehicle = await tx.vehicle.findFirst({where:{id:vehicleId,status:'AVAILABLE'}})
      if (!vehicle || (requestId && !await currentProposal(tx,{requestId,customerId,vehicleId})))
        return [404,'Vehicle or proposal unavailable']
      const active = await tx.inspection.findFirst({where:{vehicleId,preferredAt,cancelledAt:null,
        OR:[{customerId},{confirmedAt:{not:null}}]}})
      if (active) return [409,'Inspection already requested or slot confirmed']
      return [201,await tx.inspection.create({data:{id,customerId,vehicleId,requestId,preferredAt,area,channel}})]
    })
    const [code,value] = result
    if (code>=400) return fail(res,code,value)
    res.location('/api/v1/inspections/'+id).status(code).json(present(value,false))
  })
  api.patch('/:id',async (req,res)=>{
    const input = change.safeParse(req.body)
    if (!input.success) return fail(res,400,'Invalid action')
    const confirm = input.data.action==='confirm'
    if (confirm && !res.locals.owner) return forbidden(res)
    const where = {id:req.params.id,...res.locals.scope}
    const result = await db.$transaction(async tx=>{
      const row = await tx.inspection.findFirst({where})
      if (!row) return null
      const now = new Date()
      if (row.cancelledAt || row.preferredAt<=now) return false
      if (confirm) {
        const {vehicleId,preferredAt} = row
        if (row.confirmedAt || !await tx.vehicle.findFirst({where:{id:vehicleId,status:'AVAILABLE'}})) return false
        if (await tx.inspection.findFirst({where:{vehicleId,preferredAt,cancelledAt:null,confirmedAt:{not:null}}})) return false
      }
      if (res.locals.owner) await audit(tx,'Inspections',confirm?'Confirmed':'Cancelled',row.id)
      return tx.inspection.update({where:{id:row.id},data:confirm ? {confirmedAt:now} : {cancelledAt:now}})
    })
    if (result===null) return missing(res)
    if (!result) return fail(res,409,'Inspection action unavailable')
    res.json(present(result,res.locals.owner))
  })
  return api
}
