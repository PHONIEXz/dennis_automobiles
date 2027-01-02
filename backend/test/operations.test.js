import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {once} from 'node:events'
import {createClient} from '@libsql/client'
import {migrate} from '../fixtures/local.js'
import {connect} from '../src/database.js'
import {createApp} from '../src/app.js'
import {ownerRoute} from '../src/owner-routes.js'
import {customerRoute} from '../src/customer-site.js'

test('owner actions, public contact settings and isolated support threads',async t=>{
  const dir=await mkdtemp('/tmp/operations-')
  const config={url:'file:'+dir+'/ops.db'}
  const sql=createClient(config)
  await migrate(sql)
  const db=connect(config)
  const sessions=['a','b','c'].map(id=>({token:id.repeat(64),role:id==='a'?'owner':'customer',customerId:id,expires:Date.now()+60000}))
  const server=createApp(db,sessions).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(async()=>{server.close();await db.$disconnect();sql.close();await rm(dir,{recursive:true,force:true})})
  for (const id of ['b','c']) await db.customer.create({data:{id,name:id,email:id+'@example.org'}})
  async function call(user,path,status=200,method='GET',body,key=crypto.randomUUID()){
    const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/v1/'+path,{
      method,headers:{Authorization:'Bearer '+user.repeat(64),'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(body)})
    const data=await res.json()
    assert.equal(res.status,status,path+' '+data.error)
    return data
  }
  assert.equal(customerRoute('activity','GET'),false)
  assert.equal(customerRoute('business','PUT'),false)
  assert.equal(ownerRoute('/api/v1/business','PUT'),true)
  await call('d','activity',401)
  await call('b','activity',403)
  assert.equal((await call('d','business')).delivery,'')

  const settings={email:'desk@example.org',phone:'08012345678',whatsapp:'2348012345678',address:'Garage',delivery:'  Pickup only  ',hours:'Weekdays',version:0}
  await call('b','business',403,'PUT',settings)
  await call('a','business',400,'PUT',{...settings,phone:'test'})
  await call('a','business',400,'PUT',{...settings,delivery:'X'.repeat(401)})
  await call('a','business',200,'PUT',settings)
  await call('a','business',409,'PUT',settings)
  assert.equal((await call('d','business')).address,'Garage')
  assert.equal((await call('d','business')).delivery,'Pickup only')
  await call('a','business',200,'PUT',{...settings,version:1,address:'Lekki',delivery:''})
  assert.equal((await call('d','business')).delivery,'')
  const body={subject:'Delivery query',message:'Private support text'}
  const key=crypto.randomUUID()
  const {id}=await call('b','support',200,'POST',body,key)
  assert.equal((await call('b','support',200,'POST',body,key)).id,id)
  assert.equal((await call('c','support')).items.length,0)
  assert.equal((await call('c','support/updates')).items.length,0)
  const route='support/'+id
  const unread='messages/unread'
  const first=(await call('a',unread)).items
  assert.equal(first.length,1)
  assert.equal((await call('b',unread)).items.length,0)
  assert.equal(customerRoute(route,'PATCH'),true)
  assert.equal(ownerRoute('/api/v1/'+route,'PATCH'),true)
  const reply={action:'reply',version:1,message:'Confidential answer'}
  await call('c',route,409,'PATCH',reply)
  await call('a',route,200,'PATCH',reply)
  await call('a',route,409,'PATCH',reply)
  const ticket=(await call('b','support?status=ANSWERED')).items[0]
  assert.equal(ticket.messages[1].body,reply.message)
  assert.equal(ticket.customer,undefined)
  const keys=(await call('b',unread)).items.map(i=>i.key)
  assert.equal(keys.length,1)
  await call('c',unread,200,'PATCH',{keys})
  assert.equal((await call('b',unread)).items.length,1)
  await call('b',unread,200,'PATCH',{keys})
  assert.equal((await call('b',unread)).items.length,0)
  await call('b',route,200,'PATCH',{...reply,version:2})
  assert.equal((await call('a',unread)).items.length,2)
  await call('a',unread,200,'PATCH',{keys:[first[0].key]})
  assert.equal((await call('a',unread)).items.length,1)
  await call('a',route,200,'PATCH',{version:3,action:'resolve'})
  await call('b',route,409,'PATCH',{...reply,version:4})
  await call('b',route,200,'PATCH',{version:4,action:'reopen'})
  const log=(await call('a','activity?page=1')).items
  assert.equal(log.length,4)
  assert.equal(log[0].reference,id)
  assert.doesNotMatch(JSON.stringify(log),/Private|Confidential|example.org|08012345678/)
  await sql.execute("CREATE TRIGGER stop_audit BEFORE INSERT ON OwnerActivity BEGIN SELECT RAISE(ABORT,'blocked'); END")
  await call('a',route,500,'PATCH',{action:'resolve',version:5})
  assert.equal((await call('a','support')).items[0].status,'OPEN')
})
