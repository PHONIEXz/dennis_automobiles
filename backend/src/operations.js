import {z} from 'zod'
import {createHash} from 'node:crypto'
import {audit} from './activity.js'
import {validateList} from './workflow-query.js'

const page=z.string().regex(/^[1-9]\d{0,4}$/).transform(Number).default(1)
const phone=z.string().trim().regex(/^(?:(?:0|\+?234)[789]\d{9})?$/)
const settings=z.strictObject({version:z.int().nonnegative(),email:z.email().max(254),phone,whatsapp:phone,
  address:z.string().trim().max(240),delivery:z.string().trim().max(400).optional(),hours:z.string().trim().max(160)})
const message=z.string().trim().min(1).max(2000)
const ticket=z.strictObject({subject:z.string().trim().min(3).max(120),message})
const version=z.int().positive()
const change=z.union([z.strictObject({action:z.literal('reply'),message,version}),
  z.strictObject({action:z.enum(['resolve','reopen']),version})])
const deny=res=>res.status(403).json({error:'Access denied'})
const stale=res=>res.status(409).json({error:'This record changed. Refresh and try again.'})
const invalid=res=>res.status(400).json({error:'Check the supplied fields.'})
const owner=(_req,res,next)=>res.locals.owner?next():deny(res)
const participant=(_req,res,next)=>{
  const {role,customerId}=res.locals.session
  if (!res.locals.owner && (role!=='customer'||!customerId)) return deny(res)
  res.locals.scope=res.locals.owner?{}:{customerId}
  next()
}
const paging=res=>({skip:(res.locals.list.page-1)*10,take:11})
const respond=(res,rows)=>res.json({items:rows.slice(0,10),hasMore:rows.length>10,page:res.locals.list.page})

export function operations(app,db,access,ownerOnly) {
  const list=schema=>validateList(z.strictObject({page,...schema}),ownerOnly)
  const business='/api/v1/business'
  app.get(business,...(ownerOnly?[...access,owner]:[]),async (_req,res)=>{
    const row=await db.business.findUnique({where:{id:1}})
    const {email,phone,whatsapp,address,hours,delivery='',version}=row || {email:'paulexdavid15@gmail.com',phone:'',whatsapp:'',address:'',hours:'',version:0}
    res.set('Cache-Control','no-store').json({email,phone,whatsapp,address,hours,delivery,version})
  })
  app.put(business,access,owner,async (req,res)=>{
    const parsed=settings.safeParse(req.body)
    if (!parsed.success) return invalid(res)
    const {version,...data}=parsed.data
    try {
      const result=await db.$transaction(async tx=>{
        const row=version===0?await tx.business.create({data:{id:1,...data}}):
          await tx.business.update({where:{id:1,version},data:{...data,version:{increment:1}}})
        await audit(tx,'Business','Updated contact settings')
        return row
      })
      res.json({version:result.version})
    } catch(e) {
      if (['P2002','P2025'].includes(e.code)) return stale(res)
      throw e
    }
  })
  app.get('/api/v1/activity',access,owner,list({}),async (_req,res)=>{
    respond(res,await db.ownerActivity.findMany({...paging(res),orderBy:{id:'desc'}}))
  })
  const path='/api/v1/support'
  app.get(path+'/updates',access,participant,async (_req,res)=>{
    if (res.locals.owner) return deny(res)
    const items=await db.ticket.findMany({where:res.locals.scope,orderBy:{updatedAt:'desc'},take:30,
      select:{id:true,status:true,updatedAt:true,version:true}})
    res.json({items})
  })
  app.get(path,access,participant,list({status:z.enum(['OPEN','ANSWERED','RESOLVED']).optional()}),async (_req,res)=>{
    const rows=await db.ticket.findMany({...paging(res),where:{...res.locals.scope,status:res.locals.list.status},
      orderBy:[{updatedAt:'desc'},{id:'asc'}],select:{id:true,subject:true,version:true,status:true,updatedAt:true,
        customer:res.locals.owner?{select:{name:true,email:true}}:false,
        messages:{orderBy:{id:'asc'},select:{id:true,body:true,author:true,createdAt:true}}}})
    respond(res,rows)
  })
  app.post(path,access,participant,async (req,res)=>{
    if (res.locals.owner) return deny(res)
    const parsed=ticket.safeParse(req.body)
    const key=z.uuid().safeParse(req.get('Idempotency-Key'))
    if (!parsed.success || !key.success) return invalid(res)
    const {customerId}=res.locals.scope
    const id=createHash('sha256').update(JSON.stringify([customerId,key.data])).digest('hex')
    const {subject,message}=parsed.data
    const row=await db.ticket.upsert({where:{id},update:{},create:{id,customerId,subject,
      messages:{create:{author:'Customer',body:message}}},include:{messages:{orderBy:{id:'asc'},take:1}}})
    if (row.subject!==subject || row.messages[0].body!==message) return stale(res)
    res.json({id})
  })
  app.patch(path+'/:id',access,participant,async (req,res)=>{
    const parsed=change.safeParse(req.body)
    if (!parsed.success) return invalid(res)
    const {action,message,version}=parsed.data
    const id=req.params.id
    const staff=res.locals.owner
    const status=action==='resolve'?'RESOLVED':action==='reply' && staff?'ANSWERED':'OPEN'
    const changed=await db.$transaction(async tx=>{
      const result=await tx.ticket.updateMany({where:{id,...res.locals.scope,version,
        status:action==='reopen'?'RESOLVED':{not:'RESOLVED'}},data:{status,version:{increment:1},updatedAt:new Date()}})
      if (!result.count) return false
      if (message) await tx.ticketMessage.create({data:{ticketId:id,author:staff?'Dealership':'Customer',body:message}})
      if (staff) await audit(tx,'Support',action,id)
      return true
    })
    if (!changed) return stale(res)
    res.json({status})
  })
}
