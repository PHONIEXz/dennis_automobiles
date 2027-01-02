import {Prisma} from '@prisma/client'
import {z} from 'zod'

// A message has one recipient. Scope both listing and acknowledgement to that recipient.
function sources({owner,session}) {
  const customerId=session.customerId
  const author=owner?'Customer':'Dealership'
  return [
    ['support','ticketMessage',{author,...(!owner && {ticket:{customerId}})},'ticketId'],
    ['enquiries','enquiryReply',{author,...(!owner && {enquiry:{customerId}})},'enquiryId'],
    ['orders','orderMessage',{author:owner?'Buyer':'Dealership',...(!owner && {sale:{customerId}})},'saleId'],
    ...(owner?[
      ['enquiries','enquiry',{customerId:{not:null}},'id'],
      ['orders','saleRequest',{kind:'orders',intent:{not:null}},'id']
    ]:[])
  ]
}

export function unread(app,db,access) {
  const path='/api/v1/messages/unread'
  app.use(path,access,(_req,res,next)=>{
    res.set('Cache-Control','private, no-store')
    if (!res.locals.owner && !(res.locals.session.role==='customer' && res.locals.session.customerId))
      return res.status(403).json({error:'Sign in required.'})
    next()
  })
  app.get(path,async (_req,res)=>{
    const batches=await Promise.all(sources(res.locals).map(async ([section,model,scope,parent])=>{
      const rows=await db[model].findMany({where:{...scope,messageReadAt:null},
        select:{id:true,[parent]:true}})
      return rows.map(row=>({section,thread:row[parent],key:model+':'+row.id}))
    }))
    res.json({items:batches.flat()})
  })
  app.patch(path,async (req,res)=>{
    const parsed=z.strictObject({keys:z.array(z.string().max(160)).min(1).max(100)}).safeParse(req.body)
    if (!parsed.success) return res.status(400).json({error:'Invalid receipt.'})
    for (const [,model,scope,parent] of sources(res.locals)) {
      const ids=parsed.data.keys.filter(key=>key.startsWith(model+':')).map(key=>key.slice(model.length+1))
      const values=parent==='id'?ids:ids.map(Number).filter(n=>Number.isSafeInteger(n)&&n>0&&n<=2147483647)
      if (model==='saleRequest' && values.length) {
        await db.$executeRaw`UPDATE SaleRequest SET messageReadAt=CURRENT_TIMESTAMP WHERE kind='orders' AND intent IS NOT NULL AND messageReadAt IS NULL AND id IN (${Prisma.join(values)})`
        continue
      }
      if (values.length) await db[model].updateMany({where:{...scope,id:{in:values},messageReadAt:null},
        data:{messageReadAt:new Date()}})
    }
    res.json({ok:true})
  })
}
