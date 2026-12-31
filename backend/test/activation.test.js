import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyOwnerService } from '../src/activation.js'
import { verifyStorage } from '../src/verify-storage.js'

test('missing owner or storage blocks startup before contacting database',async ()=>{
  for (const options of [{owner:{}},{store:{}}]) await assert.rejects(verifyOwnerService(null,options),/MFA/)
})

test('private storage probe checks content, rejects public reads and cleans up',async ()=>{
  for (const mode of ['private','public','corrupt','missingAuth','badRequest']) {
    const files = new Map()
    const store = {
      put:(key,body)=>files.set(key,body),
      url:key=>'https://example.com/'+key+'?signature=test',
      remove:key=>files.delete(key)
    }
    const read = async url=>{
      if (!url.search && mode==='missingAuth') return new Response('<Error><Code>InvalidArgument</Code><Message>Missing Authorization header</Message></Error>',{status:400})
      if (!url.search && mode==='badRequest') return new Response('Bad request',{status:400})
      if (!url.search && mode!=='public') return new Response(null,{status:403})
      return new Response(mode==='corrupt'?'invalid':files.get(url.pathname.slice(1)))
    }
    if (mode==='private' || mode==='missingAuth') await verifyStorage(store,read)
    else await assert.rejects(verifyStorage(store,read),/Photo read failed|private bucket/)
    assert.equal(files.size,0)
  }
})

test('owner host limits API routes and prevents framing',async t=>{
  const { ownerSite } = await import('../src/owner-site.js')
  const { once } = await import('node:events')
  const { mkdtemp,writeFile,rm } = await import('node:fs/promises')
  const dir = await mkdtemp('/tmp/owner-site-')
  await writeFile(dir+'/index.html','Owner sign in')
  const site = await ownerSite((_req,res)=>res.sendStatus(401),dir)
  const server = site.listen(0,'127.0.0.1')
  t.after(async ()=>{server.close(); await rm(dir,{recursive:true,force:true})})
  await once(server,'listening')
  const get = path=>fetch('http://127.0.0.1:'+server.address().port+path)
  const page = await get('/')
  assert.equal(await page.text(),'Owner sign in')
  assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/)
  assert.equal((await get('/api/v1/catalogue/owner')).status,401)
  assert.equal((await get('/api/v1/auth/register')).status,404)
  assert.equal((await get('/api/v1/vehicles')).status,404)
})

test('private workflows require owner sessions and exclude customer writes',async t=>{
  const {ownerRoute} = await import('../src/owner-routes.js')
  const {createApp} = await import('../src/app.js')
  const {once} = await import('node:events')
  const token = 'a'.repeat(64)
  const app = createApp({},[{token,role:'customer',customerId:'buyer',expires:Date.now()+60000}],{ownerOnly:true})
  const server = app.listen(0,'127.0.0.1')
  t.after(()=>server.close())
  await once(server,'listening')
  for (const path of ['/api/v1/enquiries','/api/v1/inspections','/api/v1/vehicle-requests']) {
    assert.equal(ownerRoute(path,'GET'),true)
    assert.equal(ownerRoute(path+'/enq_123','PATCH'),true)
    assert.equal(ownerRoute(path,'POST'),false)
    const url = 'http://127.0.0.1:'+server.address().port+path
    assert.equal((await fetch(url)).status,401)
    assert.equal((await fetch(url,{headers:{Authorization:'Bearer '+token}})).status,403)
  }
})
