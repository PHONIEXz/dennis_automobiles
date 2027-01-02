import {customerRoute} from '../src/customer-site.js'
import {ownerRoute} from '../src/owner-routes.js'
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
      method:!data?'GET':data.action || 'verified' in data?'PATCH':'POST',
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+user.repeat(64),'Idempotency-Key':key},
      body:JSON.stringify(data)})
    const body=await response.json()
    if (status===null) return response.status
    assert.equal(response.status,status,path+' '+JSON.stringify(body).slice(0,100))
    return body
  }
  const base={vehicleId:car.id,price:10000000,phone:'08012345678'}
  const order={...base,method:'Garage collection',policyVersion:'orders-v1',intent:'I can collect next week.',whatsappConsent:true}
  await call('a','orders',{...order,policyVersion:undefined},400)
  await call('a','orders',{...order,policyVersion:'old'},400)
  await call('a','orders',{...order,intent:'test'},400)
  const hold={...base,days:30}
  const verify={customerId:'a',verified:true}
  await call('a','orders',{...order,vehicleId:'1'},409)
  await call('a','orders',{...order,price:1},409)
  const newcomer=await call('b','reservations',hold)
  await call('c','reservations/'+newcomer.id,{action:'approve'})
  await call('b','reservations/'+newcomer.id,{action:'cancel'})
  await call('a','account/eligibility',verify,403)
  await call('c','account/eligibility',{...verify,customerId:'missing'},404)
  await call('c','account/eligibility',verify)
  await call('c','account/eligibility',verify)
  assert.equal(await db.ownerActivity.count({where:{area:'Customers'}}),1)
  await call('c','account/eligibility',{...verify,verified:false})
  assert.equal(await db.priorPurchase.count(),0)
  await call('c','account/eligibility',verify)
  await call('a','reservations',{...hold,days:31},400)
  const key=crypto.randomUUID()
  const first=await call('a','reservations',hold,200,key)
  assert.equal((await call('a','reservations',hold,200,key)).id,first.id)
  const path='reservations/'+first.id
  assert.deepEqual((await call('b','reservations')).items.map(row=>row.id),[newcomer.id])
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
  const chat='orders/'+ids[0]
  assert.equal(customerRoute(chat+'/messages','GET'),true)
  assert.equal(ownerRoute('/api/v1/'+chat+'/messages','GET'),true)
  assert.equal(customerRoute(chat+'/messages','POST'),false)
  assert.equal(ownerRoute('/api/v1/'+chat+'/messages','PATCH'),false)
  const row=(await call('c','orders')).items.find(r=>r.id===ids[0])
  assert.ok(row.acceptedAt && row.whatsappConsent)
  assert.equal(row.intent,order.intent)
  const msg={action:'message',version:0,body:'What time can you visit?'}
  await call('b',chat+'/messages',undefined,404)
  await call('b',chat,msg,409)
  await call('c',chat,{...msg,author:'Buyer'},400)
  await call('a',path,msg,400)
  await call('c',chat,msg)
  await call('a',chat,msg,409)
  const firstReply=(await call('a',chat+'/messages')).items[0]
  assert.equal(firstReply.author,'Dealership')
  await call('a',chat,{...msg,version:firstReply.id,body:'Monday at noon.'})
  const thread=(await call('c',chat+'/messages')).items
  assert.deepEqual(thread.map(m=>m.author),['Dealership','Buyer'])
  assert.equal((await call('c',chat+'/messages?before='+thread[1].id)).items.length,1)
  const results=await Promise.all(ids.map(id=>call('c','orders/'+id,{action:'approve'},null)))
  assert.deepEqual(results.slice().sort(),[200,409])
  assert.equal((await call('c','orders?status=DECLINED')).items.length,1)
  const closed='orders/'+ids[results.indexOf(409)]
  await call('c',closed,msg,409)
  const user=['a','b'][results.indexOf(200)]
  const pathFor='orders/'+ids[results.indexOf(200)]
  const latest=async path=>(await call('c','orders?status=APPROVED')).items.find(r=>'orders/'+r.id===path).events[0].id
  const at=new Date(Date.now()+86400000).toISOString().slice(0,16)+':00Z'
  const note='Garage 1, Lekki'
  const suggest={action:'suggest',at,version:await latest(pathFor)}
  await call(user,pathFor,{...suggest,action:'schedule',note},403)
  await call(user,pathFor,suggest)
  await call('c',pathFor,{action:'schedule',at,note,version:suggest.version},409)
  await call('c',pathFor,{action:'schedule',at,note,version:await latest(pathFor)})
  await call('c',pathFor,{action:'ready',version:await latest(pathFor)})
  assert.equal(await db.orderEvent.count({where:{activeSlot:at.replace('Z','.000Z')}}),1)
  const other=await db.vehicle.create({data:{make:'Honda',model:'Civic',year:2020,bodyType:'Sedan',
    priceNaira:10000000n,condition:'FOREIGN_USED',state:'LAGOS',town:'Lekki',status:'AVAILABLE',collections:'{"groups":[]}'}})
  const another='orders/'+(await call('a','orders',{...order,vehicleId:other.id})).id
  await call('c',another,{action:'approve'})
  const slot={action:'schedule',at,note,version:await latest(another)}
  await call('c',another,slot,409)
  await call('c',another,{...slot,at:'2020-01-01T10:00:00Z'},409)
  await call('c',pathFor,{action:'cancel'})
  assert.equal(await db.orderEvent.count({where:{activeSlot:{not:null}}}),0)
  await call('c',another,slot)
  await call('c',another,{...slot,version:await latest(another),at:new Date(Date.parse(at)+3600000).toISOString().replace('.000Z','Z')})
  assert.equal(await db.orderEvent.count({where:{activeSlot:{not:null}}}),1)
  await call('c',another,{action:'ready',version:await latest(another)})
  await call('c',another,{action:'complete'})
  assert.equal(await db.orderEvent.count({where:{activeSlot:{not:null}}}),0)
  const third=await call('a','reservations',hold)
  await call('c','reservations/'+third.id,{action:'approve'})
  const delivery=await call('a','orders',{...order,whatsappConsent:undefined,method:'Home delivery',state:'Lagos',address:'Lekki'})
  assert.equal(delivery.whatsappConsent,false)
  const pdf=user=>fetch('http://127.0.0.1:'+server.address().port+'/api/v1/orders/'+delivery.id+'/confirmation',
    {headers:{Authorization:'Bearer '+user.repeat(64)}})
  assert.equal((await pdf('a')).status,404)
  await call('c','orders/'+delivery.id,{action:'approve'})
  assert.equal((await pdf('b')).status,404)
  assert.equal((await pdf('c')).status,403)
  const file=await pdf('a')
  assert.equal(file.status,200)
  assert.match(file.headers.get('content-type'),/application\/pdf/)
  assert.match(file.headers.get('cache-control'),/no-store/)
  assert.equal(Buffer.from(await file.arrayBuffer()).subarray(0,5).toString(),'%PDF-')
  assert.equal((await call('a','reservations?status=CONVERTED')).items[0].id,third.id)
  const route='orders/'+delivery.id
  await call('c',route,{action:'complete'},409)
  await call('c',route,{action:'dispatch',version:await latest(route),at,note:'Leaving dealership'})
  await call('c',route,{action:'progress',version:await latest(route),at,note:'Arrived in Lekki'})
  await call('c',route,{action:'complete'})
  await call('a',route,msg,409)
  assert.equal((await pdf('a')).status,200)
  const updates=async who=>(await call(who,'account/updates')).items.filter(item=>item.saleId===delivery.id)
  const receipt={ids:[],keys:['Support-ticket-1']}
  await call('a','account/updates',receipt)
  await call('a','account/updates',receipt)
  assert.deepEqual((await call('a','account/updates')).seen,receipt.keys)
  assert.deepEqual((await call('b','account/updates')).seen,[])
  const history=await updates('a')
  assert.deepEqual(history.map(e=>e.stage),['delivered','progress','dispatch','approved'])
  assert.equal((await updates('b')).length,0)
  const idsRead={ids:history.map(e=>e.id)}
  await call('b','account/updates',idsRead)
  assert.ok((await updates('a')).every(e=>!e.readAt))
  await call('a','account/updates',idsRead)
  assert.ok((await updates('a')).every(e=>e.readAt))
  assert.equal(await availability(),'SOLD')
  await db.priorPurchase.deleteMany()
  assert.equal((await call('a','account')).returning,true)
})
