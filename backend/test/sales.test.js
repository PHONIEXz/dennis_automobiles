import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {createClient} from '@libsql/client'
import {migrate} from '../fixtures/local.js'
import {connect} from '../src/database.js'
import {createApp} from '../src/app.js'
import {once} from 'node:events'

test('sales approval, privacy, eligibility, expiry, conversion and handover',async t=>{
  const dir=await mkdtemp('/tmp/sales-')
  const config={url:'file:'+dir+'/data.db'}
  const sql=createClient(config)
  await migrate(sql)
  const db=connect(config)
  const sessions=['a','b','c'].map(id=>({token:id.repeat(64),role:id==='c'?'owner':'customer',customerId:id,expires:Date.now()+60000}))
  const server=createApp(db,sessions,{store:{url:async()=>''}}).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(async()=>{server.close();await db.$disconnect();sql.close();await rm(dir,{recursive:true,force:true})})
  for (const id of ['a','b']) await db.customer.create({data:{id,name:id,email:id+'@example.org'}})
  const car=await db.vehicle.create({data:{make:'Toyota',model:'Corolla',year:2020,bodyType:'Sedan',
    priceNaira:10000000n,condition:'FOREIGN_USED',state:'LAGOS',town:'Lekki',status:'AVAILABLE',collections:'{"groups":[]}'}})
  const availability=async()=> (await db.vehicle.findUnique({where:{id:car.id}})).status
  async function call(user,path,data,status=200,key=crypto.randomUUID()){
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/v1/'+path,{
      method:!data?'GET':data.action || data.verified?'PATCH':'POST',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+user.repeat(64),'Idempotency-Key':key},
      body:JSON.stringify(data)})
    const body=await response.json()
    if (status===null) return response.status
    assert.equal(response.status,status,path+' '+JSON.stringify(body).slice(0,100))
    return body
  }
  const base={vehicleId:car.id,price:10000000,phone:'08012345678'}
  const order={...base,method:'Garage collection'}
  const hold={...base,days:30}
  const verify={customerId:'a',verified:true}
  await call('a','orders',{...order,vehicleId:'1'},409)
  await call('a','orders',{...order,price:1},409)
  await call('a','reservations',hold,409)
  await call('a','account/eligibility',verify,403)
  await call('c','account/eligibility',verify)
  await call('a','reservations',{...hold,days:31},400)
  const key=crypto.randomUUID()
  const first=await call('a','reservations',hold,200,key)
  assert.equal((await call('a','reservations',hold,200,key)).id,first.id)
  const path='reservations/'+first.id
  assert.equal((await call('b','reservations')).items.length,0)
  await call('b',path,{action:'cancel'},409)
  await call('a',path,{action:'approve'},403)
  assert.equal(await availability(),'AVAILABLE')
  const approved=await call('c',path,{action:'approve'})
  assert.equal(Date.parse(approved.expiresAt)-Date.parse(approved.approvedAt),30*86400000)
  assert.equal(await availability(),'RESERVED')
  await call('b','orders',order,409)
  await db.saleRequest.update({where:{id:first.id},data:{expiresAt:new Date(0)}})
  await call('a','catalogue/preview')
  assert.equal(await availability(),'AVAILABLE')
  assert.equal((await call('a','reservations')).items[0].status,'EXPIRED')
  const second=await call('a','reservations',hold)
  await call('c','reservations/'+second.id,{action:'approve'})
  await call('a','reservations/'+second.id,{action:'cancel'})
  assert.equal(await availability(),'AVAILABLE')
  const ids=await Promise.all(['a','b'].map(async user=>(await call(user,'orders',order)).id))
  const results=await Promise.all(ids.map(id=>call('c','orders/'+id,{action:'approve'},null)))
  assert.deepEqual(results.slice().sort(),[200,409])
  assert.equal((await call('c','orders?status=DECLINED')).items.length,1)
  await call('c','orders/'+ids[results.indexOf(200)],{action:'cancel'})
  const third=await call('a','reservations',hold)
  await call('c','reservations/'+third.id,{action:'approve'})
  const delivery=await call('a','orders',{...base,method:'Home delivery',state:'Lagos',address:'Lekki'})
  await call('c','orders/'+delivery.id,{action:'approve'})
  assert.equal((await call('a','reservations?status=CONVERTED')).items[0].id,third.id)
  await call('c','orders/'+delivery.id,{action:'complete'})
  assert.equal(await availability(),'SOLD')
  await db.priorPurchase.deleteMany()
  assert.equal((await call('a','account')).returning,true)
})
