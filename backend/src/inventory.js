import { Router } from 'express'
import { z } from 'zod'
import { Condition, Region, ListingStatus } from '@prisma/client'
import { timingSafeEqual } from 'node:crypto'

export const visible = ['AVAILABLE','RESERVED','SOLD']
const sorts = {
  newest:{createdAt:'desc'}, priceAsc:{priceNaira:'asc'}, priceDesc:{priceNaira:'desc'},
  yearAsc:{year:'asc'}, yearDesc:{year:'desc'}, mileageAsc:{mileageKm:{sort:'asc',nulls:'last'}}
}
const text = z.string().trim().min(1).max(80)
const integer = (min,max) => z.string().regex(/^\d{1,12}$/).transform(Number).pipe(z.int().min(min).max(max))
const price = z.string().regex(/^[1-9]\d{0,14}$/).transform(BigInt)
const filters = z.strictObject({
  q:text.optional(), make:text.optional(), model:text.optional(), bodyType:text.optional(),
  fuel:text.optional(), transmission:text.optional(), town:text.optional(),
  state:z.enum(Region).optional(), condition:z.enum(Condition).optional(),
  status:z.enum(ListingStatus).optional(),
  minPrice:price.optional(), maxPrice:price.optional(),
  from:integer(1886,2100).optional(), to:integer(1886,2100).optional(),
  maxMileage:integer(0,2147483647).optional(),
  sort:z.enum(Object.keys(sorts)).default('newest'),
  page:integer(1,100000).default(1), limit:integer(1,50).default(12)
}).refine(f=>!(f.minPrice>f.maxPrice || f.from>f.to))
const change = z.strictObject({expectedStatus:z.enum(ListingStatus),status:z.enum(ListingStatus)})
const transitions = {
  DRAFT:['AVAILABLE','ARCHIVED'], AVAILABLE:['RESERVED','SOLD','ARCHIVED'],
  RESERVED:['AVAILABLE','SOLD'], SOLD:['ARCHIVED'], ARCHIVED:['DRAFT']
}
const media = {orderBy:{position:'asc'},select:{objectKey:true,caption:true}}
const preview = {id:true,make:true,model:true,year:true,priceNaira:true}
const details = {
  ...preview, bodyType:true, condition:true, state:true, town:true, status:true,
  mileageKm:true, fuel:true, transmission:true, description:true
}
const serialise = row => ({...row,priceNaira:String(row.priceNaira)})
const missing = res => res.status(404).json({error:'Vehicle not found'})

function criteria(f,owner) {
  const where = {status:f.status ?? (owner ? undefined : {in:visible})}
  for (const key of ['make','model','bodyType','fuel','transmission','town','state','condition']) {
    if (f[key]) where[key] = f[key]
  }
  if (f.minPrice || f.maxPrice) where.priceNaira = {gte:f.minPrice,lte:f.maxPrice}
  if (f.from || f.to) where.year = {gte:f.from,lte:f.to}
  if (f.maxMileage !== undefined) where.mileageKm = {lte:f.maxMileage}
  if (f.q) where.AND = f.q.split(/\s+/).map(word=>{
    const contains = word.replace(/[\\%_]/g,'\\$&')
    const OR = ['make','model','bodyType','town','fuel','transmission'].map(key=>({[key]:{contains}}))
    if (/^\d{4}$/.test(word)) OR.push({year:Number(word)})
    if (Object.hasOwn(Region,word.toUpperCase())) OR.push({state:word.toUpperCase()})
    return {OR}
  })
  return where
}

// Local development only. No role or identity is accepted from the browser demo.
export function localSessions(env) {
  if (env.NODE_ENV==='production' || env.TURSO_DATABASE_URL || env.TURSO_AUTH_TOKEN) return []
  const tokens = [env.LOCAL_CUSTOMER_TOKEN,env.LOCAL_OWNER_TOKEN]
  if (!tokens.some(Boolean)) return []
  if (tokens[0]===tokens[1] || tokens.some(t=>!t || !/^[a-f0-9]{64}$/.test(t))) {
    throw new Error('Configure two distinct 32-byte hexadecimal local tokens')
  }
  return tokens.map((token,i)=>({token,customerId:i?undefined:'local-buyer',role:i?'owner':'customer',expires:Date.now()+3600000}))
}

export const requireSession = sessions => (req,res,next)=>{
    res.set('Cache-Control','private, no-store')
    const token = /^Bearer ([a-f0-9]{64})$/i.exec(req.get('Authorization') || '')?.[1]
    const session = token && sessions.find(s=>s.expires>Date.now() &&
      timingSafeEqual(Buffer.from(token),Buffer.from(s.token)))
    if (!session) return res.status(401).set('WWW-Authenticate','Bearer').json({error:'Sign in required'})
    res.locals.session = session
    res.locals.owner = session.role==='owner'
    next()
  }

export function inventory(db,sessions) {
  const api = Router()
  api.get('/public/vehicles',async (_req,res)=>{
    const rows = await db.vehicle.findMany({
      where:{status:'AVAILABLE'},orderBy:[{createdAt:'desc'},{id:'asc'}],take:6,
      select:{...preview,media:{...media,take:1}}
    })
    res.json({items:rows.map(serialise)})
  })

  api.use('/vehicles',requireSession(sessions))
  api.get('/vehicles',async (req,res)=>{
    const parsed = filters.safeParse(req.query)
    if (!parsed.success) return res.status(400).json({error:'Invalid inventory filters'})
    const f = parsed.data
    if (!res.locals.owner && f.status && !visible.includes(f.status)) {
      return res.status(403).json({error:'Private inventory'})
    }
    const where = criteria(f,res.locals.owner)
    const [total,rows] = await db.$transaction([
      db.vehicle.count({where}),
      db.vehicle.findMany({where,orderBy:[sorts[f.sort],{id:'asc'}],
        skip:(f.page-1)*f.limit,take:f.limit,select:{...details,media:{...media,take:1}}})
    ])
    res.json({items:rows.map(serialise),total,page:f.page,limit:f.limit,pages:Math.ceil(total/f.limit)})
  })
  api.get('/vehicles/:id',async (req,res)=>{
    const row = await db.vehicle.findFirst({
      where:{id:req.params.id,status:res.locals.owner ? undefined : {in:visible}},select:{...details,media}
    })
    if (!row) return missing(res)
    res.json(serialise(row))
  })
  api.patch('/vehicles/:id/availability',async (req,res)=>{
    if (!res.locals.owner) return res.status(403).json({error:'Owner access required'})
    const parsed = change.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({error:'Invalid status change'})
    const {expectedStatus,status} = parsed.data
    if (!transitions[expectedStatus].includes(status)) return res.status(409).json({error:'Transition unavailable'})
    const id = req.params.id
    const result = await db.vehicle.updateMany({where:{id,status:expectedStatus},data:{status}})
    if (result.count) return res.json({id,status})
    if (!await db.vehicle.findUnique({where:{id},select:{id:true}})) return missing(res)
    res.status(409).json({error:'Availability changed. Refresh the listing.'})
  })
  return api
}
