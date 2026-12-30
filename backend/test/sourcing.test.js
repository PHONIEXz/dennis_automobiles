import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { createClient } from '@libsql/client'
import { connect,settings } from '../src/database.js'
import { createApp } from '../src/app.js'
import { localSessions } from '../src/inventory.js'

test('sourcing API on local libSQL', async t=>{
  const dir = await mkdtemp(join(tmpdir(),'sourcing-'))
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
  await sql.executeMultiple(await readFile('prisma/migrations/0001_foundation/migration.sql','utf8'))
  execFileSync(process.execPath,['src/seed.js'],{env:{DATABASE_URL:env.DATABASE_URL,PATH:process.env.PATH}})
  const url = 'http://127.0.0.1:'+server.address().port+'/api/v1/vehicle-requests'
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
  const input = {vehicle:'Toyota Corolla',state:'LAGOS',budgetNaira:'12000000',channel:'WhatsApp',contact:'0801 234 5678',consent:true}
  const key = crypto.randomUUID()
  const post = (body,status,token=buyer)=>request('POST','',token,status,body,key)
  await t.test('customer consent, phone, budget and identity',async ()=>{
    await post(input,401,null)
    await post(input,403,owner)
    for (const patch of [{customerId:'other'},{budgetNaira:'0'},{contact:'012'},{consent:false}]) await post({...input,...patch},400)
    assert.equal(await db.vehicleRequest.count(),0)
  })
  const created = await post(input,201)
  const path = '/'+created.id
  const change = (body,status=200,token=owner)=>request('PATCH',path,token,status,body)
  const source = {action:'source',followUpAt:new Date(Date.now()+86400000).toISOString()}
  const propose = {action:'propose',vehicleId:'7'}
  await t.test('private history and duplicate-safe retries',async ()=>{
    assert.deepEqual(await post(input,200),created)
    await post({...input,vehicle:'Honda'},409)
    await request('GET',path,other,404)
    assert.equal((await request('GET','',other,200)).items.length,0)
    assert.equal((await request('GET','?status=RECEIVED',owner,200)).items.length,1)
    await change(source,403,buyer)
    await change({action:'close'},404,other)
    await change(propose,409)
    await change({...source,followUpAt:'2020-01-01T00:00:00Z'},400)
  })
  await t.test('follow-up, matching and persistence',async ()=>{
    assert.equal((await change(source)).status,'SOURCING')
    await request('GET',path+'/candidates',buyer,403)
    const candidates = await request('GET',path+'/candidates',owner,200)
    assert.deepEqual(candidates.items.map(v=>v.id),['7'])
    for (const vehicleId of ['3','5','1']) await change({...propose,vehicleId},409)
    const row = await change(propose)
    assert.equal(row.matches[0].priceNaira,'8500000')
    await db.$disconnect()
    const stored = await request('GET',path,buyer,200)
    assert.equal(stored.matches[0].id,'7')
    assert.equal(stored.events.length,3)
    assert.equal(stored.contact,'+2348012345678')
  })
  await t.test('refine, restart and close',async ()=>{
    const edit = {action:'refine',preferences:{...input,preferredYears:'2010'}}
    await change(edit,403)
    const row = await change(edit,200,buyer)
    assert.equal(row.status,'RECEIVED')
    assert.equal(row.followUpAt,null)
    assert.equal(row.matches.length,0)
    await change(source)
    assert.equal((await change(propose)).matches.length,1)
    assert.equal((await change({action:'close'},200,buyer)).status,'CLOSED')
    await change(source,409)
  })
})
