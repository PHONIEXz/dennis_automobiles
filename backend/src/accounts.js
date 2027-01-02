import {archiveId} from './delete-account.js'
import {rateLimit} from 'express-rate-limit'
import {verifyPurchase} from './purchase-verification.js'
import {eligible} from './sales.js'
import {Router} from 'express'
import {z} from 'zod'
import {visible} from './inventory.js'

const profile = z.strictObject({
  name:z.string().trim().min(1).max(100),
  phone:z.string().trim().regex(/^(?:(?:0|\+234)[789]\d{9})?$/),
  address:z.string().trim().max(160),
  state:z.enum(['','Lagos','Oyo','Ogun'])
})
const change = z.strictObject({
  listing:z.union([z.number().int().min(1).max(12),z.string().regex(/^[\w-]{1,100}$/)]),
  saved:z.boolean()
})
const denied = res=>res.status(403).json({error:'Account access denied'})
const invalid = res=>res.status(400).json({error:'Check your account details.'})
const saved = async (db,customerId)=>(await db.favourite.findMany({
  where:{customerId},orderBy:{savedAt:'desc'},select:{listing:true}
})).map(({listing})=>listing.startsWith('sample:')?Number(listing.slice(7)):listing.slice(4))

export function accounts(db,access,allowSamples) {
  const api = Router()
  api.use(access)
  api.get('/customers',async (req,res)=>{
    if (!res.locals.owner) return denied(res)
    const page = Number(new URL(req.url,'https://localhost').searchParams.get('page') || 1)
    if (!Number.isInteger(page) || page<1 || page>99999) return invalid(res)
    const rows = await db.customer.findMany({where:{id:{not:archiveId}},
      select:{id:true,name:true,email:true,createdAt:true,priorPurchase:{select:{customerId:true}},
        sales:{where:{kind:'orders',status:'COMPLETED'},orderBy:{updatedAt:'desc'},take:5,
          select:{id:true,title:true,updatedAt:true}},
        profile:{select:{phone:true,state:true}},
        _count:{select:{enquiries:true,requests:true,inspections:true,sales:{where:{kind:'orders',status:'COMPLETED'}}}}},
      orderBy:[{createdAt:'desc'},{id:'asc'}],skip:(page-1)*20,take:21
    })
    res.json({items:rows.slice(0,20),hasMore:rows.length>20,page})
  })
  api.patch('/eligibility',async (req,res)=>{
    if (!res.locals.owner) return denied(res)
    const parsed = z.strictObject({customerId:z.string().min(1).max(300),verified:z.boolean()}).safeParse(req.body)
    if (!parsed.success) return invalid(res)
    const {customerId,verified} = parsed.data
    if (customerId===archiveId) return invalid(res)
    try {
      const found=await db.$transaction(tx=>verifyPurchase(tx,customerId,verified))
      if (!found) return res.status(404).json({error:'Customer no longer available. Refresh the list.'})
    } catch (error) {
      console.error('Purchase verification failed',/^P\d{4}$/.test(error.code)?error.code:'database')
      return res.status(503).json({error:'Could not confirm purchase verification. Refresh the list before retrying.'})
    }
    res.json({verified})
  })
  api.use((_req,res,next)=>{
    const {role,customerId} = res.locals.session
    if (role!=='customer' || !customerId) return denied(res)
    res.locals.id = customerId
    next()
  })
  api.get('/updates',async (_req,res)=>{
    const items=await db.orderEvent.findMany({where:{sale:{customerId:res.locals.id}},
      include:{sale:{select:{title:true}}},orderBy:{id:'desc'},take:100})
    const receipts=await db.receipt.findMany({where:{customerId:res.locals.id},select:{key:true}})
    res.json({items,seen:receipts.map(row=>row.key)})
  })
  api.post('/updates',async (req,res)=>{
    const key=z.string().max(160).regex(/^(Support|Enquiries|Inspections|Orders|Reservations|Requests)-[A-Za-z0-9_.:-]+$/)
    const parsed=z.strictObject({ids:z.array(z.int().positive()).max(100),keys:z.array(key).max(200).default([])}).safeParse(req.body)
    if (!parsed.success) return invalid(res)
    const customerId=res.locals.id
    await db.$transaction(async tx=>{
      const {ids,keys}=parsed.data
      if (ids.length) await tx.orderEvent.updateMany({where:{id:{in:ids},sale:{customerId},readAt:null},data:{readAt:new Date()}})
      if (!keys.length) return
      const existing=await tx.receipt.findMany({where:{customerId},select:{key:true}})
      const fresh=new Set(keys)
      for (const row of existing) fresh.delete(row.key)
      if (fresh.size) await tx.receipt.createMany({data:Array.from(fresh,key=>({customerId,key}))})
      const cutoff=await tx.receipt.findFirst({where:{customerId},orderBy:{id:'desc'},skip:999})
      if (cutoff) await tx.receipt.deleteMany({where:{customerId,id:{lt:cutoff.id}}})
    })
    res.json({ok:true})
  })
  const recent=async (client,customerId)=>(await client.recentView.findMany({
    where:{customerId},orderBy:{id:'desc'},take:8
  })).map(row=>JSON.parse(row.listing))
  const history=z.union([z.strictObject({listing:change.shape.listing}),z.strictObject({clear:z.literal(true)})])
  api.post('/recent',rateLimit({windowMs:60000,limit:90,keyGenerator:(_req,res)=>res.locals.id}),async (req,res)=>{
    const input=history.safeParse(req.body)
    if (!input.success) return invalid(res)
    const customerId=res.locals.id
    const id=input.data.listing
    if (!input.data.clear && (typeof id==='number' ? !allowSamples || await db.hiddenSample.findUnique({where:{id}}) :
      !await db.vehicle.findFirst({where:{id,collections:{not:null},status:{in:visible}},select:{id:true}})))
      return res.status(404).json({error:'Listing unavailable'})
    const rows=await db.$transaction(async tx=>{
      if (input.data.clear) await tx.recentView.deleteMany({where:{customerId}})
      else {
        const data={customerId,listing:JSON.stringify(id)}
        await tx.recentView.deleteMany({where:data})
        const keep=await tx.recentView.findMany({where:{customerId},orderBy:{id:'desc'},take:7,select:{id:true}})
        if (keep.length===7) await tx.recentView.deleteMany({where:{customerId,id:{lt:keep[6].id}}})
        await tx.recentView.create({data})
      }
      return recent(tx,customerId)
    })
    res.json({recent:rows})
  })
  api.get('/',async (_req,res)=>{
    const customerId = res.locals.id
    const details = await db.customerProfile.findUnique({where:{customerId},select:{phone:true,address:true,state:true}})
    res.json({recent:await recent(db,customerId),returning:await eligible(db,customerId),details:details || {},saved:await saved(db,customerId)})
  })
  api.post('/profile',async (req,res)=>{
    const parsed = profile.safeParse(req.body)
    if (!parsed.success) return invalid(res)
    const {name,...details} = parsed.data
    const customerId = res.locals.id
    await db.customer.update({where:{id:customerId},data:{name,profile:{upsert:{create:details,update:details}}}})
    res.json({name,...details})
  })
  api.post('/favourites',async (req,res)=>{
    const input = change.safeParse(req.body)
    if (!input.success) return invalid(res)
    const customerId = res.locals.id
    const id = input.data.listing
    const sample = typeof id==='number'
    const key = {customerId,listing:sample?'sample:'+id:'car:'+id}
    if (input.data.saved) {
      if (sample ? !allowSamples || await db.hiddenSample.findUnique({where:{id}}) : !await db.vehicle.findFirst({where:{id,collections:{not:null},status:{in:visible}},select:{id:true}}))
        return res.status(404).json({error:'Listing unavailable'})
      await db.favourite.upsert({where:{customerId_listing:key},create:key,update:{}})
    } else await db.favourite.deleteMany({where:key})
    res.json({saved:await saved(db,customerId)})
  })
  return api
}
