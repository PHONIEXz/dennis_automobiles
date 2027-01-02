import {audit} from './activity.js'
import {listingDetails} from './listing-details.js'
import express from 'express'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { z } from 'zod'
import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { requireSession, visible } from './inventory.js'

export function objectStore(client,Bucket) {
  return {
    put:(Key,Body)=>client.send(new PutObjectCommand({Bucket,Key,Body,ContentType:'image/webp',CacheControl:'private, no-store'})),
    remove:Key=>client.send(new DeleteObjectCommand({Bucket,Key})),
    url:Key=>getSignedUrl(client,new GetObjectCommand({Bucket,Key}),{expiresIn:300})
  }
}
export function r2(env) {
  if (!env.R2_ACCOUNT_ID) return null
  const account = z.string().regex(/^[0-9a-f]{32}$/).parse(env.R2_ACCOUNT_ID)
  const required = z.string().min(1)
  const client = new S3Client({region:'auto',endpoint:'https://'+account+'.r2.cloudflarestorage.com',
    forcePathStyle:true,requestChecksumCalculation:'WHEN_REQUIRED',
    credentials:{accessKeyId:required.parse(env.R2_ACCESS_KEY_ID),secretAccessKey:required.parse(env.R2_SECRET_ACCESS_KEY)}})
  return objectStore(client,required.parse(env.R2_BUCKET))
}

const angles = ['Front','Side','Rear','Interior','Dashboard','Engine']
const text = z.string().trim().min(1).max(80)
const schema = z.strictObject({
  make:text,model:text,year:z.int().min(1900).max(new Date().getFullYear()+1),
  price:z.int().positive().max(999999999999),town:text,location:z.enum(['Lagos','Ogun','Oyo']),
  type:text,condition:z.enum(['Foreign Used','Locally Used','Brand New']),
  fuel:text,transmission:text,mileage:z.int().min(0).max(2147483647).nullable(),
  status:z.enum(['Available','Reserved','Sold']),hidden:z.boolean(),featured:z.boolean(),
  details:listingDetails.optional(),description:z.string().max(1500),groups:z.array(text).max(6),
  views:z.array(z.union([z.literal('keep'),z.literal(''),z.string().max(2000000).regex(/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/)])).length(6),
  replaceSample:z.int().min(1).max(12).optional(),
  version:z.iso.datetime().optional()
})
const title = value=>value.toLowerCase().split('_').map(s=>s[0].toUpperCase()+s.slice(1)).join(' ')
const conflict = res=>res.status(409).json({error:'Listing changed. Refresh and try again.'})
const bad = (res,error)=>res.status(400).json({error})
async function decode(data) {
  const image = sharp(Buffer.from(data.split(',')[1],'base64'),{limitInputPixels:4000000,failOn:'warning'})
  const meta = await image.metadata()
  if (meta.format!=='webp' || meta.pages>1) throw Error()
  return image.rotate().resize({width:1280,height:1280,fit:'inside',withoutEnlargement:true}).webp({quality:85}).toBuffer()
}
export function catalogue(db,sessions,store) {
  const api = express.Router()
  api.use((_req,res,next)=>{
    res.set('Cache-Control','private, no-store')
    if (!store) return res.status(503).json({error:'Photo storage is not configured.'})
    next()
  })
  const hiddenSamples=async client=>(await client.hiddenSample.findMany({orderBy:{id:'asc'}})).map(row=>row.id)
  const list = mode=>async (req,res)=>{
    const guest = mode==='guest', owner = mode==='owner'
    const rows = await db.vehicle.findMany({
      where:{collections:{not:null},status:guest?'AVAILABLE':{in:owner?[...visible,'DRAFT']:visible}},
      orderBy:[{featured:'desc'},{createdAt:'desc'},{id:'asc'}],take:guest?6:undefined,include:{media:true}
    })
    const items = await Promise.all(rows.map(async v=>{
      const views = Array(6).fill('')
      await Promise.all(v.media.filter(m=>!guest || m.position===0).map(async m=>{
        views[m.position] = owner ? await store.url(m.objectKey)
          : '/api/v1/catalogue/'+(guest?'front/':'photo/')+m.id
      }))
      const basic = {id:v.id,name:v.make+' '+v.model,make:v.make,model:v.model,year:v.year,
        condition:title(v.condition),location:title(v.state),featured:v.featured,views,image:views[0],managed:true}
      if (guest) return {...basic,groups:[]}
      const {groups,status:draftStatus,details={},replaceSample} = JSON.parse(v.collections)
      const status = v.status==='DRAFT'?draftStatus:title(v.status)
      return {...basic,replaceSample:owner?replaceSample:undefined,version:v.updatedAt,price:Number(v.priceNaira),hidden:v.status==='DRAFT',
        town:v.town,type:v.bodyType,description:v.description,groups,details,
        mileage:owner?v.mileageKm??'':v.mileageKm===null?'On request':v.mileageKm.toLocaleString('en-NG')+' km',
        fuel:v.fuel,transmission:v.transmission,status,availability:status}
    }))
    res.json({items,hiddenSamples:await hiddenSamples(db)})
  }
  const redirect = guest=>async (req,res)=>{
    const media = await db.vehicleMedia.findFirst({where:{id:req.params.id,
      vehicle:{collections:{not:null},status:guest?'AVAILABLE':{in:visible}}}})
    if (!media) return res.sendStatus(404)
    if (guest) {
      const previews = await db.vehicle.findMany({where:{collections:{not:null},status:'AVAILABLE'},
        orderBy:[{featured:'desc'},{createdAt:'desc'},{id:'asc'}],take:6,select:{id:true}})
      if (media.position!==0 || !previews.some(v=>v.id===media.vehicleId)) return res.sendStatus(404)
    }
    res.redirect(await store.url(media.objectKey))
  }
  api.get('/front/:id',redirect(true))
  api.get('/preview',list('guest'))
  api.use(requireSession(sessions))
  api.get('/photo/:id',redirect(false))
  api.get('/',list('customer'))
  api.use('/owner',(_req,res,next)=>res.locals.owner?next():res.status(403).json({error:'Owner access required'}))
  api.get('/owner',list('owner'))
  api.patch('/owner/samples',express.json({limit:'1kb'}),async (req,res)=>{
    const parsed=z.strictObject({id:z.union([z.int().min(1).max(12),z.literal('all')]),hidden:z.boolean()}).safeParse(req.body)
    if (!parsed.success) return bad(res,'Choose a sample vehicle.')
    const {id,hidden}=parsed.data
    const ids=id==='all' ? Array.from({length:12},(_,i)=>i+1) : [id]
    const result=await db.$transaction(async tx=>{
      if (hidden) {
        const current=await hiddenSamples(tx)
        const data=ids.filter(n=>!current.includes(n)).map(id=>({id}))
        if (data.length) await tx.hiddenSample.createMany({data})
      } else await tx.hiddenSample.deleteMany({where:{id:{in:ids}}})
      await audit(tx,'Inventory',hidden?'Removed sample listings':'Restored sample listings',String(id))
      return hiddenSamples(tx)
    })
    res.json({hiddenSamples:result})
  })
  api.delete('/owner/:id',async (req,res)=>{
    const version = z.iso.datetime().safeParse(req.get('If-Match'))
    if (!version.success) return bad(res,'Missing version')
    const result = await db.$transaction(async tx=>{
      const result=await tx.vehicle.updateMany({where:{id:req.params.id,collections:{not:null},
      sales:{none:{status:'APPROVED'}},updatedAt:new Date(version.data),status:{not:'ARCHIVED'}},data:{status:'ARCHIVED'}})
      if (result.count) await audit(tx,'Inventory','Archived',req.params.id)
      return result
    })
    if (!result.count) return conflict(res)
    res.sendStatus(204)
  })
  async function save(req,res) {
    const parsed = schema.safeParse(req.body)
    if (!parsed.success) return bad(res,'Check listing fields and photo sizes.')
    const d = parsed.data
    const id = req.params.id || randomUUID()
    const old = await db.vehicle.findFirst({where:{id,collections:{not:null},status:{not:'ARCHIVED'}},include:{media:true}})
    if (req.params.id && (!old || old.updatedAt.toISOString()!==d.version)) return conflict(res)
    const replacement=old?JSON.parse(old.collections).replaceSample:d.replaceSample
    const media = [], uploads = []
    for (const [position,value] of d.views.entries()) {
      if (!value) continue
      let objectKey = old?.media.find(m=>m.position===position)?.objectKey
      if (value!=='keep') {
        objectKey = 'vehicles/'+id+'/'+randomUUID()+'.webp'
        try { uploads.push([objectKey,await decode(value)]) }
        catch { return bad(res,'Invalid '+angles[position]+' photo.') }
      }
      if (!objectKey) return bad(res,'Missing photo')
      media.push({position,objectKey,caption:angles[position]})
    }
    if (!d.hidden && media.length!==6) return bad(res,'Add all six views before publishing.')
    const data = {make:d.make,model:d.model,year:d.year,priceNaira:BigInt(d.price),town:d.town,state:d.location.toUpperCase(),
      bodyType:d.type,condition:d.condition.toUpperCase().replaceAll(' ','_'),mileageKm:d.mileage,
      fuel:d.fuel,transmission:d.transmission,description:d.description,featured:d.featured,
      collections:JSON.stringify({replaceSample:d.hidden?replacement:undefined,groups:d.groups,status:d.status,details:d.details ?? (old ? JSON.parse(old.collections).details : undefined)}),status:d.hidden?'DRAFT':d.status.toUpperCase()}
    const discard = async keys=>{
      const results = await Promise.allSettled(keys.map(key=>store.remove(key)))
      if (results.some(r=>r.status==='rejected')) console.error('Photo cleanup required')
    }
    try {
      for (const [key,bytes] of uploads) await store.put(key,bytes)
    } catch {
      await discard(uploads.map(([key])=>key))
      return res.status(502).json({error:'Photo upload failed. Please retry.'})
    }
    // Never delete uploaded objects on an ambiguous database commit.
    const saved = await db.$transaction(async tx=>{
      if (!old) await tx.vehicle.create({data:{id,...data}})
      else {
        const updated = await tx.vehicle.updateMany({where:{id,updatedAt:old.updatedAt,sales:{none:{status:'APPROVED'}}},data})
        if (!updated.count) return false
        const retained = media.filter(m=>d.views[m.position]==='keep').map(m=>m.objectKey)
        await tx.vehicleMedia.deleteMany({where:{vehicleId:id,objectKey:{notIn:retained}}})
      }
      if (replacement && !d.hidden)
        await tx.hiddenSample.upsert({where:{id:replacement},create:{id:replacement},update:{}})
      await audit(tx,'Inventory',(old?'Updated':'Added')+' · '+data.status,id)
      if (uploads.length) await tx.vehicleMedia.createMany({data:media.filter(m=>d.views[m.position]!=='keep').map(m=>({...m,vehicleId:id}))})
      return true
    })
    if (!saved) {
      await discard(uploads.map(([key])=>key))
      return conflict(res)
    }
    if (old) await discard(old.media.filter(m=>!media.some(n=>n.objectKey===m.objectKey)).map(m=>m.objectKey))
    res.status(old?200:201).json({id})
  }
  const body = express.json({limit:'13mb'})
  api.post('/owner',body,save)
  api.put('/owner/:id',body,save)
  return api
}
