import {featuredCars} from '../../src/featured.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp,rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { createClient } from '@libsql/client'
import { connect } from '../src/database.js'
import { createApp } from '../src/app.js'
import { migrate } from '../fixtures/local.js'

test('managed inventory and private photo access',async t=>{
  const dir = await mkdtemp(join(tmpdir(),'inventory-'))
  const config = {url:'file:'+join(dir,'test.db')}
  const sql = createClient(config)
  const db = connect(config)
  const objects = new Map()
  let fail = false
  const store = {
    async put(key,body) {
      if (fail && objects.size===1) throw Error()
      objects.set(key,body)
    },
    async remove(key) { objects.delete(key) },
    async url(key) { return 'https://example.com/'+key }
  }
  const owner = 'a'.repeat(64), buyer = 'b'.repeat(64)
  const expires = Date.now()+60000
  const server = createApp(db,[{token:owner,role:'owner',expires},{token:buyer,role:'customer',customerId:'buyer',expires}],{store}).listen(0,'127.0.0.1')
  t.after(async ()=>{
    server.close()
    sql.close()
    await db.$disconnect()
    await rm(dir,{recursive:true,force:true})
  })
  await once(server,'listening')
  await migrate(sql)
  const base = 'http://127.0.0.1:'+server.address().port
  const root = '/api/v1/catalogue'
  async function call(path,token,status,body,method=body?'POST':'GET',version) {
    const headers = {'Content-Type':'application/json'}
    if (token) headers.Authorization='Bearer '+token
    if (version) headers['If-Match']=version
    const r = await fetch(base+path,{headers,method,body:JSON.stringify(body),redirect:'manual'})
    const text = await r.text()
    assert.equal(r.status,status,path+' '+text.slice(0,120))
    if (status===200 || status===201) return JSON.parse(text)
  }
  const webp = await sharp({create:{width:64,height:64,channels:3,background:'red'}}).webp().toBuffer()
  const photo = 'data:image/webp;base64,'+webp.toString('base64')
  const path = root+'/owner'
  const row = async ()=>(await call(path,owner,200)).items[0]
  const data = {make:'Example',model:'Car',year:2025,location:'Ogun',town:'Sagamu',price:4000000,
    condition:'Foreign Used',type:'SUV',status:'Available',hidden:false,featured:true,
    mileage:5000,transmission:'Automatic',fuel:'Petrol',description:'',groups:[],views:Array(6).fill(photo)}
  await t.test('deny guests, customers, missing views and invalid bytes',async ()=>{
    await call(path,null,401,data)
    await call(path,buyer,403,data)
    await call(path,buyer,403)
    await call(path,owner,400,{...data,views:Array(6).fill('')})
    await call(path,owner,400,{...data,views:Array(6).fill('data:image/webp;base64,AAAA')})
    assert.equal(objects.size,0)
  })
  await t.test('failed upload leaves no listing or partial files',async ()=>{
    fail = true
    await call(path,owner,502,data)
    fail = false
    assert.equal(objects.size,0)
    assert.equal(await db.vehicle.count(),0)
  })
  const details={engine:'2.0L',drive:'Front-wheel drive',consumption:7.2,owners:0,
    inspected:'2025-04-12',findings:'Brakes checked',faults:'Damaged trim',history:'Ex-showroom',
    registration:'Verified by dealership',reviewed:'2025-04-12'}
  await t.test('validate reports and manual document checks',async ()=>{
    for (const invalid of [{owners:-1},{inspected:'2020-01-01'},{findings:'ok'},{vin:'private'},
      {registration:'Verified by dealership'},{reviewed:'2999-01-01'},{registration:'Issue found',reviewed:'2025-04-12'},
      {inspected:'2025-02-30',findings:'test'},{faults:'x'.repeat(1201)}])
      await call(path,owner,400,{...data,details:invalid})
    assert.equal(objects.size,0)
  })
  const {id} = await call(path,owner,201,{...data,details,hidden:true,replaceSample:12})
  const edit = path+'/'+id
  const draft = await row()
  assert.equal(draft.replaceSample,12)
  assert.deepEqual((await call(root,buyer,200)).hiddenSamples,[])
  assert.deepEqual(draft.details,details)
  const update = {...data,views:Array(6).fill('keep'),version:draft.version}
  await t.test('draft isolation and publication',async ()=>{
    assert.equal((await call(root,buyer,200)).items.length,0)
    assert.equal((await call(root+'/preview',null,200)).items.length,0)
    await call(edit,owner,200,update,'PUT')
    assert.deepEqual((await call(root,buyer,200)).hiddenSamples,[12])
    await call(path+'/samples',owner,200,{id:12,hidden:false},'PATCH')
    await call(edit,owner,409,update,'PUT')
    await db.$disconnect()
    const preview = (await call(root+'/preview',null,200)).items[0]
    assert.equal(preview.views.filter(Boolean).length,1)
    assert.equal(preview.price,undefined)
    assert.equal(preview.details,undefined)
    await call(preview.image,null,302)
    const car = (await call(root,buyer,200)).items[0]
    assert.deepEqual(car.details,details)
    assert.equal(car.views.filter(Boolean).length,6)
    await call(car.views[4],null,401)
    await call(car.views[4].replace('photo','front'),null,404)
    const example={id:1,featured:true}
    assert.deepEqual(featuredCars([example,{...preview,featured:false}],{1:true}).map(c=>c.id),[car.id,1])
    const media=await db.vehicleMedia.findMany({where:{vehicleId:id},orderBy:{position:'asc'}})
    assert.equal(new Set(car.views).size,6)
    for (const [i,url] of car.views.entries()) {
      const response=await fetch(base+url,{headers:{Cookie:'__Host-dennis='+buyer},redirect:'manual'})
      assert.equal(response.status,302)
      assert.equal(response.headers.get('location'),'https://example.com/'+media[i].objectKey)
      assert.ok(objects.has(media[i].objectKey))
    }
  })
  await t.test('only owners can retire and restore samples without touching the single real car',async ()=>{
    const route=path+'/samples'
    const one={id:1,hidden:true}
    await call(route,owner,400,{id:13,hidden:true},"PATCH")
    await call(route,buyer,403,one,'PATCH')
    await call(route,null,401,one,'PATCH')
    await call(route,owner,400,{id,hidden:true},'PATCH')
    await call(route,owner,200,one,'PATCH')
    assert.deepEqual((await call(root,buyer,200)).hiddenSamples,[1])
    await call(route,owner,200,{id:'all',hidden:true},'PATCH')
    await db.$disconnect()
    const guest=await call(root+'/preview',null,200)
    assert.equal(guest.hiddenSamples.length,12)
    assert.deepEqual(guest.items.map(car=>car.id),[id])
    assert.equal(objects.size,6)
    await call(route,owner,200,{id:12,hidden:false},'PATCH')
    assert.equal((await call(root,buyer,200)).hiddenSamples.length,11)
    await call(route,owner,200,{id:'all',hidden:false},'PATCH')
    assert.deepEqual((await call(root,buyer,200)).hiddenSamples,[])
  })
  await t.test('only owner can edit or clear reports without replacing media',async ()=>{
    const before=await row()
    const editData={...update,details:{...details,faults:'Repaired trim'},version:before.version}
    await call(edit,buyer,403,editData,'PUT')
    await call(edit,owner,200,editData,'PUT')
    assert.equal((await call(root,buyer,200)).items[0].details.faults,'Repaired trim')
    await call(edit,owner,200,{...update,details:{},version:(await row()).version},'PUT')
    assert.deepEqual((await row()).details,{})
    assert.deepEqual((await row()).views,before.views)
  })
  await t.test('replace one view, hide, archive and retain an empty catalogue',async ()=>{
    const before = await row()
    update.views[3] = photo
    await call(edit,owner,200,{...update,version:before.version},'PUT')
    const after = await row()
    assert.equal(objects.size,6)
    assert.equal(after.views.filter((src,i)=>src!==before.views[i]).length,1)
    await call(edit,owner,200,{...update,hidden:true,version:after.version},'PUT')
    assert.equal((await call(root,buyer,200)).items.length,0)
    await call(edit,owner,409,null,'DELETE',before.version)
    await call(edit,owner,204,null,'DELETE',(await row()).version)
    assert.equal(await row(),undefined)
    assert.equal((await call(root+'/preview',null,200)).items.length,0)
  })
})
