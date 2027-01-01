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

test('enquiry API on local libSQL', async t=>{
  const dir = await mkdtemp(join(tmpdir(),'enquiries-'))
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
  const url = 'http://127.0.0.1:'+server.address().port+'/api/v1/enquiries'
  const buyer = env.LOCAL_CUSTOMER_TOKEN
  const owner = env.LOCAL_OWNER_TOKEN
  const request = async (method,path,token,expected,body,key)=>{
    const headers = {'Content-Type':'application/json'}
    if (token) headers.Authorization='Bearer '+token
    if (key) headers['Idempotency-Key']=key
    const response = await fetch(url+path,{method,headers,body:JSON.stringify(body)})
    const result = await response.json()
    assert.equal(response.status,expected,JSON.stringify(result))
    assert.match(response.headers.get('cache-control'),/no-store/)
    return result
  }
  const input = {name:' Ada ',email:'ada@example.com',phone:'0801 234 5678',message:'Can I inspect this vehicle?',vehicleId:'7'}
  const key = crypto.randomUUID()
  const post = (body,status,token=buyer)=>request('POST','',token,status,body,key)

  await t.test('validate before writing and reject private inventory',async ()=>{
    await post(input,401,null)
    await post(input,403,owner)
    for (const patch of [{customerId:'other'},{name:' '},{email:'bad'},{phone:'111'},{message:' '},{message:'x'.repeat(2001)}]) {
      await post({...input,...patch},400)
    }
    await post({...input,vehicleId:'missing'},404)
    for (const status of ['DRAFT','ARCHIVED']) {
      await db.vehicle.update({where:{id:'1'},data:{status}})
      await post({...input,vehicleId:'1'},404)
    }
    assert.equal(await db.enquiry.count(),0)
  })

  const receipt = await post(input,201)
  const path = '/'+receipt.id
  await t.test('persist once and return a minimal receipt on retry',async ()=>{
    assert.deepEqual(Object.keys(receipt).sort(),['createdAt','id','resolvedAt','vehicleId'])
    await db.$disconnect()
    assert.deepEqual(await post(input,200),receipt)
    await post({...input,message:'Different question'},409)
    assert.equal(await db.enquiry.count(),1)
    const row = await request('GET',path,owner,200)
    assert.equal(row.contact,'ada@example.com · +2348012345678')
    assert.equal(row.senderName,'Ada')
    assert.equal(row.message,input.message)
  })
  await t.test('isolate customers and support general enquiries',async ()=>{
    await request('GET',path,null,401)
    await request('GET',path,other,404)
    assert.equal((await request('GET','',other,200)).items.length,0)
    assert.ok(!('contact' in await request('GET',path,buyer,200)))
    const general = await request('POST','',buyer,201,{...input,phone:'',vehicleId:undefined})
    assert.equal(general.vehicleId,null)
    assert.equal((await request('GET','?status=open',buyer,200)).items.length,2)
    await request('GET','?page=0',owner,400)
  })
  await t.test('private replies survive reconnect and reject stale or unrelated writes',async ()=>{
    const reply={action:'reply',version:0,message:'We can help.'}
    await request('PATCH',path,other,409,reply)
    await request('PATCH',path,owner,200,reply)
    await request('PATCH',path,owner,409,reply)
    await request('PATCH',path,buyer,200,{...reply,version:1,message:'Thank you'})
    await request('PATCH',path,owner,409,{status:'resolved',version:1})
    await db.$disconnect()
    assert.deepEqual((await request('GET',path,buyer,200)).replies.map(r=>r.author),['Dealership','Customer'])
    await request('GET',path,other,404)
  })
  await t.test('only the owner can resolve and reopen',async ()=>{
    const resolve = {status:'resolved'}
    await request('PATCH',path,buyer,403,resolve)
    await request('PATCH',path,owner,400,{...resolve,message:'overwrite'})
    const closed = await request('PATCH',path,owner,200,resolve)
    assert.ok(closed.resolvedAt)
    assert.deepEqual(await request('PATCH',path,owner,200,resolve),closed)
    assert.equal((await request('GET','?status=resolved',buyer,200)).items.length,1)
    assert.equal((await request('PATCH',path,owner,200,{status:'open'})).resolvedAt,null)
  })
})
