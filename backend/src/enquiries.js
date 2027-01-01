import {audit} from './activity.js'
import { validateList } from './workflow-query.js'
import { duplicate } from './constraints.js'
import { Router } from 'express'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { visible } from './inventory.js'

const phone = z.string().trim().max(32)
  .transform(value=>value.replace(/[ ()-]/g,''))
  .pipe(z.string().regex(/^(?:0|\+234)[789]\d{9}$/,'Use a Nigerian mobile number'))
  .transform(value=>value.replace(/^0/,'+234'))

const submission = z.strictObject({
  name:z.string().trim().min(1).max(100).regex(/^[^\x00-\x1f]+$/),
  email:z.string().trim().max(254).pipe(z.email()),
  phone:z.union([z.literal(''),phone]).optional(),
  message:z.string().trim().min(1).max(2000),
  vehicleId:z.string().trim().min(1).max(100).optional()
})
const query = z.strictObject({
  status:z.enum(['open','resolved']).optional(),
  page:z.string().regex(/^[1-9]\d{0,4}$/).transform(Number).default(1)
})
const receipt = {id:true,vehicleId:true,createdAt:true,resolvedAt:true}
const missing = res=>res.status(404).json({error:'Enquiry not found'})

function replay(res, row, input) {
  if (Object.keys(input).some(key=>row[key]!==input[key])) {
    return res.status(409).json({error:'Use a new Idempotency-Key for a different enquiry'})
  }
  const {id,vehicleId,createdAt,resolvedAt} = row
  return res.json({id,vehicleId,createdAt,resolvedAt})
}

export function enquiries(db,access,ownerOnly) {
  const api = Router()
  api.get('/',validateList(query,ownerOnly))
  api.use(access)
  api.use((_req,res,next)=>{
    const {role,customerId} = res.locals.session
    if (!res.locals.owner && (role!=='customer' || !customerId)) {
      return res.status(403).json({error:'Customer account required'})
    }
    res.locals.scope = res.locals.owner ? {} : {customerId}
    res.locals.fields = {...receipt,message:true,senderName:true,contact:res.locals.owner,
      version:true,updatedAt:true,replies:{orderBy:{id:'asc'},select:{id:true,body:true,author:true,createdAt:true}}}
    next()
  })

  api.post('/',async (req,res)=>{
    if (res.locals.owner) return res.status(403).json({error:'Customer account required'})
    if (!req.is('application/json')) return res.status(415).json({error:'Send a JSON body'})
    const parsed = submission.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({
      error:'Check the enquiry fields', fields:z.flattenError(parsed.error).fieldErrors
    })
    const key = req.get('Idempotency-Key')
    if (key!==undefined && !z.uuid().safeParse(key).success) {
      return res.status(400).json({error:'Idempotency-Key must be a UUID'})
    }
    const {name,email,phone,message,vehicleId=null} = parsed.data
    const {customerId} = res.locals.session
    const data = {customerId,senderName:name,contact:[email,phone].filter(Boolean).join(' · '),message,vehicleId}
    const id = key && 'enq_'+createHash('sha256').update(customerId+'|'+key).digest('hex')
    const previous = ()=>db.enquiry.findFirst({where:{id,customerId}})
    if (id) {
      const row = await previous()
      if (row) return replay(res,row,data)
    }
    try {
      const row = await db.$transaction(async tx=>{
        if (vehicleId && !await tx.vehicle.findFirst({
          where:{id:vehicleId,status:{in:visible}},select:{id:true}
        })) return null
        return tx.enquiry.create({data:{id,...data},select:receipt})
      })
      if (!row) return res.status(404).json({error:'Vehicle not found'})
      return res.status(201).location('/api/v1/enquiries/'+row.id).json(row)
    } catch (error) {
      if (id && duplicate(error,'Enquiry.id')) {
        const row = await previous()
        if (row) return replay(res,row,data)
      }
      throw error
    }
  })

  api.get('/',async (req,res)=>{
    const {page,status} = res.locals.list
    const where = {...res.locals.scope}
    if (status) where.resolvedAt = status==='open' ? null : {not:null}
    const rows = await db.enquiry.findMany({
      where,select:res.locals.fields,orderBy:[{createdAt:'desc'},{id:'desc'}],
      skip:(page-1)*20,take:21
    })
    res.json({items:rows.slice(0,20),page,hasMore:rows.length>20})
  })

  api.get('/:id',async (req,res)=>{
    const row = await db.enquiry.findFirst({
      where:{id:req.params.id,...res.locals.scope},select:res.locals.fields
    })
    if (!row) return missing(res)
    res.json(row)
  })

  api.patch('/:id',async (req,res)=>{
    if (req.body?.action==='reply') {
      const input=z.strictObject({action:z.literal('reply'),version:z.int().nonnegative(),
        message:z.string().trim().min(1).max(2000)}).safeParse(req.body)
      if (!input.success) return res.status(400).json({error:'Check your reply and refresh the enquiry.'})
      const {version,message}=input.data
      const enquiryId=req.params.id
      const staff=res.locals.owner
      const saved=await db.$transaction(async tx=>{
        const change=await tx.enquiry.updateMany({
          where:{id:enquiryId,...res.locals.scope,resolvedAt:null,version},
          data:{version:{increment:1},updatedAt:new Date()}})
        if (!change.count) return false
        await tx.enquiryReply.create({data:{enquiryId,body:message,author:staff?'Dealership':'Customer'}})
        if (staff) await audit(tx,'Enquiries','Replied',enquiryId)
        return true
      })
      if (!saved) return res.status(409).json({error:'Enquiry unavailable or changed. Refresh before replying.'})
      return res.json({status:'Reply sent'})
    }
    if (!res.locals.owner) return res.status(403).json({error:'Owner access required'})
    const parsed = z.strictObject({status:z.enum(['open','resolved']),version:z.int().nonnegative().optional()}).safeParse(req.body)
    if (!parsed.success) return res.status(400).json({error:'Choose open or resolved'})
    const id = req.params.id
    const resolve = parsed.data.status==='resolved'
    const row = await db.$transaction(async tx=>{
      const result=await tx.enquiry.updateMany({
        where:{id,version:parsed.data.version,resolvedAt:resolve ? null : {not:null}},
        data:{version:{increment:1},updatedAt:new Date(),resolvedAt:resolve ? new Date() : null}
      })
      if (!result.count && parsed.data.version!==undefined) return false
      if (result.count) await audit(tx,'Enquiries',resolve?'Resolved':'Reopened',id)
      return tx.enquiry.findUnique({where:{id},select:receipt})
    })
    if (row===false) return res.status(409).json({error:'Enquiry changed. Refresh before updating.'})
    if (!row) return missing(res)
    res.json(row)
  })
  return api
}
