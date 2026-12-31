import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { createClient } from '@libsql/client'
import { connect,settings } from '../src/database.js'
import { createApp } from '../src/app.js'
import { localSessions,migrate } from '../fixtures/local.js'

test('inspections API on local libSQL', async t=>{
  const dir = await mkdtemp(join(tmpdir(),'inspections-'))
  const env = {DATABASE_URL:'file:'+join(dir,'test.db'),LOCAL_CUSTOMER_TOKEN:'a'.repeat(64),LOCAL_OWNER_TOKEN:'b'.repeat(64)}
  const config = settings(env)
  const sql = createClient(config)
  const db = connect(config)
  const sessions = localSessions(env)
  const other = 'c'.repeat(64)
  sessions.push({token:other,customerId:'other',role:'customer',expires:Date.now()+60000})
  const server = createApp(db,sessions).listen(0,'127.0.0.1')
  t.after(async ()=>{
    server.close()
    sql.close()
    await db.$disconnect()
    await rm(dir,{recursive:true,force:true})
  })
  await once(server,'listening')
  await migrate(sql)
  execFileSync(process.execPath,['src/seed.js'],{env:{DATABASE_URL:env.DATABASE_URL,PATH:process.env.PATH}})
  const url = 'http://127.0.0.1:'+server.address().port+'/api/v1/inspections'
  const buyer = env.LOCAL_CUSTOMER_TOKEN
  const owner = env.LOCAL_OWNER_TOKEN
  const request = async (method,path,token,expected,body,key)=>{
    const headers = {'Content-Type':'application/json'}
    if (token) headers.Authorization='Bearer '+token
    if (key) headers['Idempotency-Key']=key
    const response = await fetch(url+path,{method,headers,body:JSON.stringify(body)})
    const result = await response.json()
    if (expected===null) return {code:response.status,result}
    assert.equal(response.status,expected,JSON.stringify(result))
    assert.match(response.headers.get('cache-control'),/no-store/)
    return result
  }
  await db.customer.create({data:{id:'other',name:'Other',email:'other@example.com'}})
  const input = {vehicleId:'1',date:'2099-05-01',time:'Morning',area:'Lekki',channel:'WhatsApp'}
  const key = crypto.randomUUID()
  const post = (body,status,token=buyer,retry=crypto.randomUUID())=>request('POST','',token,status,body,retry)
  await t.test('access, dates and inventory',async ()=>{
    await post(input,401,null)
    await post(input,403,owner)
    await request('POST','',buyer,400,input)
    for (const patch of [{date:'2020-01-01'},{date:'2099-02-29'},{area:' '},{customerId:'other'}])
      await post({...input,...patch},400)
    for (const vehicleId of ['3','5','missing']) await post({...input,vehicleId},404)
  })
  const retries = await Promise.all([post(input,null,buyer,key),post(input,null,buyer,key)])
  assert.deepEqual(retries.map(r=>r.code).sort(),[200,201])
  const row = retries[0].result
  assert.deepEqual(row,retries[1].result)
  const path = '/'+row.id
  const patch = (action,token,status,target=path)=>request('PATCH',target,token,status,{action})
  await t.test('WAT, persistence, retries and private history',async ()=>{
    assert.equal(row.preferredAt,'2099-05-01T08:00:00.000Z')
    assert.equal(row.status,'REQUESTED')
    await db.$disconnect()
    assert.deepEqual(await post(input,200,buyer,key),row)
    await post({...input,time:'Afternoon'},409,buyer,key)
    await post(input,409)
    await request('GET',path,other,404)
    assert.equal((await request('GET','',other,200)).items.length,0)
    await patch('cancel',other,404)
    await patch('confirm',buyer,403)
  })
  await t.test('one confirmation per vehicle window, cancellation releases it',async ()=>{
    const second = await post(input,201,other,key)
    assert.equal((await request('GET','',owner,200)).items.length,2)
    assert.equal((await patch('confirm',owner,200)).status,'CONFIRMED')
    const booked = await request('GET','?status=CONFIRMED',owner,200)
    assert.equal(booked.items.length,1)
    assert.deepEqual(Object.keys(booked.items[0].customer).sort(),['email','name'])
    assert.equal((await request('GET','?status=CONFIRMED',buyer,200)).items[0].customer,undefined)
    await patch('confirm',owner,409,'/'+second.id)
    assert.equal((await patch('cancel',buyer,200)).status,'CANCELLED')
    await patch('confirm',owner,409)
    await patch('confirm',owner,200,'/'+second.id)
  })
  await t.test('only current proposals belonging to the buyer',async ()=>{
    const customerId = 'local-buyer'
    const {id:requestId} = await db.vehicleRequest.create({data:{customerId,retryKey:key,
      vehicle:'Toyota',state:'LAGOS',budgetNaira:12000000n,contact:'08012345678',
      channel:'WhatsApp',consentAt:new Date(),status:'MATCHED'}})
    const linked = {...input,requestId,vehicleId:'7',time:'Afternoon'}
    await post(linked,404)
    await db.proposal.create({data:{requestId,customerId,vehicleId:'7'}})
    await post(linked,404,other)
    assert.equal((await post(linked,201)).requestId,requestId)
    await db.vehicleRequest.update({where:{id:requestId},data:{status:'CLOSED'}})
    await post({...linked,time:'Morning'},404)
  })
  await t.test('limit counts cancelled bookings and allows retries',async ()=>{
    for (const day of ['02','03','04']) await post({...input,date:'2099-05-'+day},201)
    await post({...input,date:'2099-05-05'},429)
    assert.equal((await post(input,200,buyer,key)).status,'CANCELLED')
  })
})
