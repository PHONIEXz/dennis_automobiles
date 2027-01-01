import {audit} from './activity.js'
import { validateList } from './workflow-query.js'
import { duplicate } from './constraints.js'
import { Router } from 'express'
import { Condition, Region, RequestStatus } from '@prisma/client'
import { z } from 'zod'

const text = z.string().trim().min(1).max(100)
const preferences = z.strictObject({
  vehicle:text.regex(/[\p{L}\p{N}]/u), preferredYears:text.nullish(), condition:z.enum(Condition).nullish(),
  state:z.enum(Region), town:text.nullish(),
  budgetNaira:z.string().regex(/^[1-9]\d{0,14}$/).transform(BigInt),
  preferences:z.string().trim().max(1000).nullish(), flexibility:text.nullish(), timing:text.nullish(),
  channel:z.enum(['WhatsApp','Phone call']),
  contact:z.string().trim().max(32).transform(s=>s.replace(/[ ()-]/g,''))
    .pipe(z.string().regex(/^(0|\+234)[789]\d{9}$/)).transform(s=>s.replace(/^0/,'+234')),
  consent:z.literal(true)
})
const actions = z.discriminatedUnion('action',[
  z.strictObject({action:z.literal('refine'),preferences}),
  z.strictObject({action:z.literal('source'),followUpAt:z.iso.datetime({offset:true})}),
  z.strictObject({action:z.literal('propose'),vehicleId:text}),
  z.strictObject({action:z.literal('close')})
])
const filter = z.strictObject({
  status:z.enum(RequestStatus).optional(),
  page:z.string().regex(/^[1-9]\d{0,4}$/).transform(Number).default(1)
})
const receipt = {id:true,status:true,createdAt:true,updatedAt:true}
const include = {
  events:{orderBy:[{createdAt:'asc'},{id:'asc'}],select:{status:true,note:true,createdAt:true}},
  proposals:{include:{vehicle:{select:{id:true,make:true,model:true,year:true,status:true,priceNaira:true,state:true}}}}
}
function present(row) {
  const {retryKey,customerId,proposals,budgetNaira,...fields} = row
  const cycle = row.events.findLast(event=>event.status==='SOURCING')
  const matches = row.status==='MATCHED' ? proposals
    .filter(p=>p.vehicle.status==='AVAILABLE' && (!cycle || p.createdAt>=cycle.createdAt))
    .map(({vehicle})=>({...vehicle,priceNaira:String(vehicle.priceNaira)})) : []
  return {...fields,budgetNaira:String(budgetNaira),matches}
}
function normalise({consent,...data}) {
  return {preferredYears:null,condition:null,town:null,timing:null,preferences:null,flexibility:null,...data}
}
const missing = res=>res.status(404).json({error:'Request not found'})
const forbidden = res=>res.status(403).json({error:'Action unavailable for this account'})

function matchCriteria(row) {
  const criteria = {status:'AVAILABLE',priceNaira:{lte:row.budgetNaira}}
  if (row.condition) criteria.condition = row.condition
  if (row.flexibility!=='Open to other states') criteria.state = row.state
  const years = row.preferredYears?.match(/\d{4}/g)?.map(Number)
  if (years && row.flexibility!=='Open to other years') {
    criteria.year = {
      gte:/^up to/i.test(row.preferredYears) ? undefined : years[0],
      lte:/^from/i.test(row.preferredYears) ? undefined : years[1] ?? years[0]
    }
  }
  if (row.flexibility!=='Open to similar models') {
    const words = row.vehicle.match(/[\p{L}\p{N}]+/gu) || []
    criteria.AND = words.map(contains=>({
      OR:['make','model','bodyType'].map(field=>({[field]:{contains}}))
    }))
  }
  return criteria
}

export function sourcing(db,access,ownerOnly) {
  const api = Router()
  api.get('/',validateList(filter,ownerOnly))
  api.use(access)
  api.use((_req,res,next)=>{
    const {role,customerId} = res.locals.session
    if (!res.locals.owner && (role!=='customer' || !customerId)) return forbidden(res)
    res.locals.scope = res.locals.owner ? {} : {customerId}
    next()
  })
  api.post('/',async (req,res)=>{
    if (res.locals.owner) return forbidden(res)
    const parsed = preferences.safeParse(req.body)
    const key = z.uuid().safeParse(req.get('Idempotency-Key'))
    if (!key.success) return res.status(400).json({error:'Supply a UUID Idempotency-Key'})
    if (!parsed.success) return res.status(400).json({error:'Check request details and consent',fields:z.flattenError(parsed.error).fieldErrors})
    const {customerId} = res.locals.scope
    const retryKey = key.data
    const data = normalise(parsed.data)
    try {
      const row = await db.vehicleRequest.create({data:{
        ...data,customerId,retryKey,consentAt:new Date(),
        events:{create:{status:'RECEIVED',note:'Request submitted'}}
      },select:receipt})
      return res.location('/api/v1/vehicle-requests/'+row.id).status(201).json(row)
    } catch (err) {
      if (!duplicate(err,'VehicleRequest.customerId, VehicleRequest.retryKey')) throw err
      const row = await db.vehicleRequest.findUniqueOrThrow({where:{customerId_retryKey:{customerId,retryKey}}})
      if (Object.keys(data).some(k=>row[k]!==data[k])) return res.status(409).json({error:'Use a new key for different preferences'})
      return res.json({id:row.id,status:row.status,createdAt:row.createdAt,updatedAt:row.updatedAt})
    }
  })
  api.get('/',async (req,res)=>{
    const {page,status} = res.locals.list
    const rows = await db.vehicleRequest.findMany({
      where:{...res.locals.scope,status},select:{...receipt,customer:res.locals.owner ? {select:{name:true}} : false,vehicle:true,state:true,budgetNaira:true,followUpAt:true},
      orderBy:[{updatedAt:'desc'},{id:'asc'}],skip:(page-1)*20,take:21
    })
    res.json({page,hasMore:rows.length>20,items:rows.slice(0,20).map(r=>({...r,budgetNaira:String(r.budgetNaira)}))})
  })
  api.get('/:id',async (req,res)=>{
    const row = await db.vehicleRequest.findFirst({where:{id:req.params.id,...res.locals.scope},include})
    if (!row) return missing(res)
    res.json(present(row))
  })
  api.get('/:id/candidates',async (req,res)=>{
    if (!res.locals.owner) return forbidden(res)
    const row = await db.vehicleRequest.findUnique({where:{id:req.params.id}})
    if (!row) return missing(res)
    if (row.status==='CLOSED') return res.status(409).json({error:'This request is closed'})
    const rows = await db.vehicle.findMany({
      where:matchCriteria(row),orderBy:[{priceNaira:'asc'},{id:'asc'}],take:50,
      select:{id:true,make:true,model:true,year:true,state:true,town:true,condition:true,priceNaira:true}
    })
    res.json({items:rows.map(v=>({...v,priceNaira:String(v.priceNaira)}))})
  })
  api.patch('/:id',async (req,res)=>{
    const parsed = actions.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({error:'Check the action and its fields'})
    const {action,vehicleId,followUpAt} = parsed.data
    if (action==='refine' && res.locals.owner) return forbidden(res)
    if (['source','propose'].includes(action) && !res.locals.owner) return forbidden(res)
    if (followUpAt && Date.parse(followUpAt)<=Date.now()) return res.status(400).json({error:'Choose a future follow-up'})
    const id = req.params.id
    const result = await db.$transaction(async tx=>{
      const row = await tx.vehicleRequest.findFirst({where:{id,...res.locals.scope}})
      if (!row) return null
      if (row.status==='CLOSED') return {error:'This request is closed'}
      const data = {followUpAt:null}
      let note
      if (action==='propose') {
        if (!['SOURCING','MATCHED'].includes(row.status)) return {error:'Start sourcing first'}
        const vehicle = await tx.vehicle.findFirst({where:{id:vehicleId,...matchCriteria(row)}})
        if (!vehicle) return {error:'Choose an available listing matching the request'}
        const link = {requestId:id,customerId:row.customerId,vehicleId}
        await tx.proposal.upsert({where:{requestId_customerId_vehicleId:link},create:{...link,createdAt:new Date()},update:{createdAt:new Date()}})
        data.status='MATCHED'
        data.followUpAt=row.followUpAt
        note='Proposed '+vehicle.year+' '+vehicle.make+' '+vehicle.model
      } else if (action==='close') {
        data.status='CLOSED'
        note=res.locals.owner?'Closed by owner':'Closed by customer'
      } else {
        // Keep historical proposals linked to inspection records.

        if (action==='source') {
          data.status='SOURCING'
          data.followUpAt=new Date(followUpAt)
          note='Follow-up scheduled for '+data.followUpAt.toISOString()
        } else {
          Object.assign(data,normalise(parsed.data.preferences),{consentAt:new Date(),status:'RECEIVED'})
          note='Customer updated preferences'
        }
      }
      if (res.locals.owner) await audit(tx,'Sourcing',action,id)
      return tx.vehicleRequest.update({where:{id},data:{
        ...data,events:{create:{status:data.status,note,createdAt:new Date()}}
      },include})
    })
    if (!result) return missing(res)
    if (result.error) return res.status(409).json(result)
    res.json(present(result))
  })
  return api
}
