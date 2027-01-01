import {archiveId} from './delete-account.js'
import {createHash} from 'node:crypto'
import {z} from 'zod'
import {expire} from './sales.js'
import {visible} from './inventory.js'

const day=86400000
const wat=date=>new Date(+date+3600000).toISOString().slice(0,10)
const view=z.strictObject({vehicleId:z.string().regex(/^[\w-]{1,100}$/)})
const published={collections:{not:null},status:{in:visible}}

export const recordView=db=>async (req,res)=>{
  const {customerId,role}=res.locals.session
  if (role!=='customer' || !customerId) return res.sendStatus(403)
  const parsed=view.safeParse(req.body)
  if (!parsed.success) return res.sendStatus(400)
  const {vehicleId}=parsed.data
  if (!await db.vehicle.findFirst({where:{id:vehicleId,...published},select:{id:true}})) return res.sendStatus(404)
  const date=wat(new Date())
  const id=createHash('sha256').update(JSON.stringify([customerId,vehicleId,date])).digest('hex')
  await db.listingView.upsert({where:{id},create:{id,vehicleId,day:date},update:{}})
  res.json({ok:true})
}

// Only count recognised makes. Free-text requests may contain personal information.
const makes=['Toyota','Honda','Lexus','Mercedes-Benz','BMW','Ford','Hyundai','Kia','Nissan','Mazda','Volkswagen',
  'Acura','Peugeot','Mitsubishi','Suzuki','Land Rover','Range Rover','Chevrolet','Jeep','Audi','Volvo','Tesla',
  'Innoson','Changan','GAC','BYD','Geely','Porsche','Dodge','Subaru','Infiniti','Renault','Isuzu','Jaguar','Bentley']
function requestedBrands(requests) {
  const counts=new Map()
  for (const {vehicle} of requests) {
    const name=vehicle.replace(/\b(mercedes([ -]benz)?|benz)\b/ig,'Mercedes-Benz').replace(/\bvw\b/ig,'Volkswagen')
    const make=makes.find(m=>new RegExp('\\b'+m+'\\b','i').test(name))
    if (make) counts.set(make,(counts.get(make)||0)+1)
  }
  return [...counts].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count || a.name.localeCompare(b.name)).slice(0,5)
}

export async function report(db,now=new Date()) {
  await expire(db,now)
  const today=wat(now)
  const [year,month]=today.split('-').map(Number)
  const months=Array.from({length:6},(_,i)=>({
    month:new Date(Date.UTC(year,month-6+i,1)).toISOString().slice(0,7),sales:0,value:0n,joined:0
  }))
  const start=new Date(months[0].month+'-01T00:00:00+01:00')
  const since=wat(now-29*day)
  const [stock,sold,customers,joined,views,requests,enquiries,sourcing,inspections,active,support]=await Promise.all([
    db.vehicle.groupBy({by:['status'],where:{collections:{not:null},status:{not:'ARCHIVED'}},_count:true,_sum:{priceNaira:true}}),
    db.saleRequest.findMany({where:{kind:'orders',status:'COMPLETED',updatedAt:{gte:start}},select:{updatedAt:true,price:true}}),
    db.customer.count({where:{id:{not:archiveId}}}),
    db.customer.findMany({where:{id:{not:archiveId},createdAt:{gte:start}},select:{createdAt:true}}),
    db.listingView.groupBy({by:['vehicleId'],where:{day:{gte:since},vehicle:published},_count:true,
      orderBy:[{_count:{vehicleId:'desc'}},{vehicleId:'asc'}],take:5}),
    db.vehicleRequest.findMany({where:{createdAt:{gte:new Date(since+'T00:00:00+01:00')}},select:{vehicle:true}}),
    db.enquiry.count({where:{resolvedAt:null}}),
    db.vehicleRequest.count({where:{status:{not:'CLOSED'}}}),
    db.inspection.findMany({where:{cancelledAt:null},select:{confirmedAt:true,preferredAt:true}}),
    db.saleRequest.findMany({where:{status:{in:['PENDING','APPROVED']}},select:{kind:true,status:true,method:true,expiresAt:true}}),
    db.ticket.count({where:{status:'OPEN'}})
  ])
  const cars=await db.vehicle.findMany({where:{id:{in:views.map(v=>v.vehicleId)},...published},select:{id:true,year:true,make:true,model:true}})
  const popular=views.flatMap(v=>{
    const car=cars.find(c=>c.id===v.vehicleId)
    return car?[{name:[car.year,car.make,car.model].join(' '),count:v._count}]:[]
  })
  const period=date=>months.find(m=>m.month===wat(date).slice(0,7))
  for (const sale of sold) {
    const m=period(sale.updatedAt)
    if (m) {m.sales++;m.value+=sale.price}
  }
  for (const account of joined) {
    const m=period(account.createdAt)
    if (m) m.joined++
  }
  const inventory=Object.fromEntries(stock.map(s=>[s.status,{count:s._count,value:String(s._sum.priceNaira)}]))
  const count=predicate=>active.filter(predicate).length
  return {asOf:now,inventory,customers,months:months.map(m=>({...m,value:String(m.value)})),popular,brands:requestedBrands(requests),
    pending:{support,enquiries,sourcing,inspections:inspections.filter(i=>!i.confirmedAt).length,
      scheduled:inspections.filter(i=>i.confirmedAt && wat(i.preferredAt)>=today).length,
      orders:count(r=>r.kind==='orders' && r.status==='PENDING'),
      reservations:count(r=>r.kind==='reservations' && r.status==='PENDING'),
      expiring:count(r=>r.kind==='reservations' && r.status==='APPROVED' && r.expiresAt && +r.expiresAt<=+now+3*day),
      deliveries:count(r=>r.status==='APPROVED' && r.method==='Home delivery'),
      collections:count(r=>r.status==='APPROVED' && r.method==='Garage collection')}}
}

export const overview=db=>async (_req,res)=>{
  if (!res.locals.owner) return res.sendStatus(403)
  res.json(await report(db))
}
