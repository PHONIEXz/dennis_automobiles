import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {once} from 'node:events'
import {createClient} from '@libsql/client'
import {migrate} from '../fixtures/local.js'
import {connect} from '../src/database.js'
import {createApp} from '../src/app.js'
import {report} from '../src/overview.js'
import {ownerRoute} from '../src/owner-routes.js'
import {customerRoute} from '../src/customer-site.js'

test('private overview, daily views, WAT totals and active queues',async t=>{
  const dir=await mkdtemp('/tmp/overview-')
  const config={url:'file:'+dir+'/analytics.db'}
  const sql=createClient(config)
  await migrate(sql)
  const db=connect(config)
  const sessions=['a','b'].map(id=>({token:id.repeat(64),role:id==='a'?'owner':'customer',customerId:id,expires:Date.now()+60000}))
  const server=createApp(db,sessions).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(async()=>{server.close();await db.$disconnect();sql.close();await rm(dir,{recursive:true,force:true})})
  async function call(id,status,vehicleId) {
    const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/v1/'+(vehicleId?'listing-view':'overview'),{
      method:vehicleId?'POST':'GET',headers:{Authorization:'Bearer '+id.repeat(64),'Content-Type':'application/json'},
      body:vehicleId?JSON.stringify({vehicleId}):undefined})
    assert.equal(res.status,status)
    if (status===200) return res.json()
  }
  assert.equal(ownerRoute('/api/v1/overview','GET'),true)
  assert.equal(customerRoute('overview','GET'),false)
  assert.equal(customerRoute('listing-view','POST'),true)
  await call('c',401)
  await call('b',403)
  await call('a',403,'v')
  await call('b',404,'1')
  assert.equal((await call('a',200)).customers,0)
  const createdAt=new Date('2026-12-31T23:01:00Z')
  await db.customer.create({data:{id:'b',name:'Buyer',email:'private@example.org',createdAt}})
  const vehicle={make:'Toyota',model:'Corolla',year:2021,bodyType:'Sedan',priceNaira:15000000n,condition:'FOREIGN_USED',state:'LAGOS',town:'Lekki',collections:'{"groups":[]}'}
  for (const status of ['AVAILABLE','RESERVED','SOLD','DRAFT','ARCHIVED']) await db.vehicle.create({data:{...vehicle,id:status,status}})
  await call('b',404,'DRAFT')
  await call('b',200,'AVAILABLE')
  await call('b',200,'AVAILABLE')
  assert.deepEqual((await call('a',200)).popular,[{name:'2021 Toyota Corolla',count:1}])
  const base={customerId:'b',title:'Corolla',price:14500000n,phone:'08012345678',method:'Home delivery',kind:'orders'}
  await db.saleRequest.create({data:{...base,id:'1',vehicleId:'SOLD',status:'COMPLETED',updatedAt:createdAt}})
  await db.saleRequest.create({data:{...base,id:'2',vehicleId:'RESERVED',status:'APPROVED'}})
  await db.saleRequest.create({data:{...base,id:'3',vehicleId:'AVAILABLE',status:'PENDING'}})
  await db.vehicleRequest.create({data:{customerId:'b',vehicle:'Toyota Camry private@example.org',state:'LAGOS',retryKey:'r',budgetNaira:1n,channel:'Phone',contact:'private',consentAt:createdAt,createdAt}})
  await db.vehicle.create({data:{...vehicle,id:'held',status:'RESERVED'}})
  await db.saleRequest.create({data:{...base,id:'hold',method:null,kind:'reservations',vehicleId:'held',status:'APPROVED',expiresAt:new Date('2027-01-04T00:00Z')}})
  await db.inspection.create({data:{customerId:'b',vehicleId:'held',area:'Lekki',channel:'Phone',confirmedAt:createdAt,preferredAt:new Date('2027-01-02T08:00Z')}})
  const data=await report(db,new Date('2027-01-02T00:00Z'))
  assert.deepEqual(data.months.at(-1),{month:'2027-01',joined:1,sales:1,value:'14500000'})
  assert.deepEqual(data.inventory.AVAILABLE,{count:1,value:'15000000'})
  assert.equal(data.inventory.ARCHIVED,undefined)
  assert.deepEqual(data.brands,[{name:'Toyota',count:1}])
  assert.equal(data.pending.orders,1)
  assert.equal(data.pending.deliveries,1)
  assert.equal(data.pending.sourcing,1)
  assert.equal(data.pending.expiring,1)
  assert.equal(data.pending.scheduled,1)
  const later=await report(db,new Date('2027-01-05T00:00Z'))
  assert.equal(later.pending.expiring,0)
  assert.equal(later.pending.scheduled,0)
  assert.equal(later.inventory.AVAILABLE.count,2)
  assert.doesNotMatch(JSON.stringify(data),/private|08012345678/)
})
