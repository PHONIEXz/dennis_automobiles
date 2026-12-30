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

test('inventory HTTP contract with a migrated local database', async t=>{
  const dir = await mkdtemp(join(tmpdir(),'inventory-'))
  const env = {DATABASE_URL:'file:'+join(dir,'test.db'),LOCAL_CUSTOMER_TOKEN:'a'.repeat(64),LOCAL_OWNER_TOKEN:'b'.repeat(64)}
  const config = settings(env)
  const sql = createClient(config)
  const db = connect(config)
  const sessions = localSessions(env)
  const server = createApp(db,sessions).listen(0,'127.0.0.1')
  t.after(async ()=>{
    server.close()
    sql.close()
    await db.$disconnect()
    await rm(dir,{recursive:true,force:true})
  })
  await once(server,'listening')
  const url = 'http://127.0.0.1:'+server.address().port+'/api/v1'
  await sql.executeMultiple(await readFile('prisma/migrations/0001_foundation/migration.sql','utf8'))
  const seed = ()=>execFileSync(process.execPath,['src/seed.js'],{env:{...env,PATH:process.env.PATH}})
  seed()
  const buyer = env.LOCAL_CUSTOMER_TOKEN
  const owner = env.LOCAL_OWNER_TOKEN
  const request = async (path,token=buyer,body,expected=200)=>{
    const response = await fetch(url+path,{
      method:body?'PATCH':'GET',
      headers:{...(token?{authorization:'Bearer '+token}:{}),'content-type':'application/json'},
      body:JSON.stringify(body)
    })
    const result = await response.json()
    assert.equal(response.status,expected,path+' '+JSON.stringify(result).slice(0,120))
    if (token && expected===200) assert.match(response.headers.get('cache-control'),/no-store/)
    return result
  }
  const list = query=>request('/vehicles?'+query)
  const patch = (id,expectedStatus,status,code=200,token=owner)=>
    request('/vehicles/'+id+'/availability',token,{expectedStatus,status},code)

  await t.test('public fields are fixed and private endpoints require a session',async ()=>{
    const {items} = await request('/public/vehicles?limit=50&page=2',null)
    assert.equal(items.length,6)
    for (const item of items) {
      assert.deepEqual(Object.keys(item).sort(),['id','make','media','model','priceNaira','year'])
      assert.equal(item.media.length,1)
      assert.ok(!['3','5'].includes(item.id))
    }
    await request('/vehicles',null,undefined,401)
    await request('/vehicles/1','c'.repeat(64),undefined,401)
    await request('/vehicles?status=DRAFT',buyer,undefined,403)
    await patch(1,'AVAILABLE','SOLD',403,buyer)
    assert.deepEqual(localSessions({...env,NODE_ENV:'production'}),[])
    assert.deepEqual(localSessions({...env,TURSO_DATABASE_URL:'libsql://example.turso.io'}),[])
    assert.throws(()=>localSessions({...env,LOCAL_OWNER_TOKEN:buyer}))
  })

  await t.test('search, combined filters, media and precise price boundaries',async ()=>{
    const result = await list('q=toyota+corolla+2010&state=LAGOS&condition=LOCALLY_USED&bodyType=Sedan&minPrice=8500000&maxPrice=8500000&from=2010&to=2010')
    assert.equal(result.total,1)
    assert.equal(result.items[0].priceNaira,'8500000')
    assert.equal((await list('maxPrice=8499999')).total,0)
    assert.equal((await list('status=RESERVED')).items[0].id,'3')
    assert.equal((await list('q=%25')).total,0)
    assert.equal((await list('make=Toyota&model=Corolla&fuel=Petrol&town=Ikeja&transmission=Automatic&maxMileage=142000')).total,1)
    assert.equal((await request('/vehicles/7')).media.length,6)
    await request('/vehicles/missing',buyer,undefined,404)
  })

  await t.test('pagination, sorting and invalid input',async ()=>{
    const first = await list('limit=2&sort=priceAsc')
    assert.equal(first.pages,5)
    assert.deepEqual(first.items.map(x=>x.id),['7','8'])
    assert.equal((await list('limit=2&page=2&sort=priceAsc')).items[0].id,'9')
    assert.equal((await list('sort=mileageAsc')).items[0].id,'6')
    assert.equal((await list('sort=yearDesc')).items[0].year,2023)
    for (const q of ['sort=oops','page=0','limit=51','from=2023&to=2010','minPrice=2&maxPrice=1','maxPrice=1.5','state=OYO&state=LAGOS','unknown=1']) {
      await request('/vehicles?'+q,buyer,undefined,400)
    }
  })

  await t.test('owner transitions, stale updates and unpublished vehicles',async ()=>{
    await patch(1,'AVAILABLE','RESERVED')
    await patch(1,'AVAILABLE','SOLD',409)
    await patch(1,'RESERVED','AVAILABLE')
    await patch(1,'AVAILABLE','SOLD')
    await patch(1,'SOLD','AVAILABLE',409)
    await patch(1,'SOLD','ARCHIVED')
    await patch(2,'AVAILABLE','ARCHIVED')
    await patch(2,'ARCHIVED','DRAFT')
    seed()
    assert.equal((await list('')).total,7)
    assert.equal((await request('/vehicles',owner)).total,9)
    await request('/vehicles/1',buyer,undefined,404)
    await request('/vehicles/2',buyer,undefined,404)
    assert.equal((await request('/vehicles/2',owner)).status,'DRAFT')
    await patch(2,'DRAFT','AVAILABLE')
    await patch(2,'AVAILABLE','INVALID',400)
    await patch(42,'AVAILABLE','RESERVED',404)
    sessions[0].expires=0
    await request('/vehicles',buyer,undefined,401)
  })
})
