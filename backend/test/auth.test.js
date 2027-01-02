import { migrate } from '../fixtures/local.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp,rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient } from '@libsql/client'
import { Secret } from 'otpauth'
import { connect } from '../src/database.js'
import { createApp } from '../src/app.js'
import { ownerConfig,hashPassword } from '../src/auth.js'
import { mailer } from '../src/mail.js'

test('authenticated API',async t=>{
  const dir = await mkdtemp(join(tmpdir(),'accounts-'))
  const config = {url:'file:'+join(dir,'db')}
  const sql = createClient(config)
  const db = connect(config)
  const password = 'a long example passphrase'
  const email = 'buyer@example.com'
  const env = {OWNER_EMAIL:'owner@example.com',OWNER_PASSWORD_HASH:await hashPassword(password),
    OWNER_TOTP_SECRET:new Secret({size:20}).base32}
  const owner = ownerConfig(env)
  let receive
  const server = createApp(db,undefined,{owner,deliver:message=>receive(message)}).listen(0,'127.0.0.1')
  t.after(async ()=>{
    server.close()
    sql.close()
    await db.$disconnect()
    await rm(dir,{recursive:true,force:true})
  })
  await once(server,'listening')
  await migrate(sql)
  async function call(path,status,body,token,method=body?'POST':'GET') {
    const headers = {'Content-Type':'application/json'}
    if (token) headers.Authorization='Bearer '+token
    const response = await fetch('http://127.0.0.1:'+server.address().port+'/api/v1/'+path,
      {method,headers,body:JSON.stringify(body)})
    const text = await response.text()
    assert.equal(response.status,status,path+' '+text.slice(0,45))
    assert.match(response.headers.get('cache-control'),/no-store/)
    if (status===200) return JSON.parse(text)
  }
  async function challenge(purpose) {
    const mail = new Promise(resolve=>{receive=resolve})
    await call('auth/email',202,{email,purpose})
    return (await mail).code
  }
  const login = ()=>call('auth/login',200,{email,password})
  await t.test('verification, scope and logout',async ()=>{
    const expired = await challenge('register')
    await db.emailCode.updateMany({data:{expiresAt:new Date(0)}})
    await call('auth/register',400,{name:'Buyer',password,code:expired})
    const code = await challenge('register')
    const data = {name:'Buyer',password,code}
    await call('auth/register',400,{...data,role:'owner'})
    await call('auth/register',204,data)
    await call('auth/register',400,data)
    assert.match((await db.customer.findFirst()).passwordHash,/^\$argon2id/)
    const {token} = await login()
    assert.notEqual((await db.loginSession.findFirst()).digest,token)
    await call('auth/demo',404,{},token)
    await call('vehicles',200,undefined,token)
    await call('vehicles/1/availability',403,{},token,'PATCH')
    await call('auth/logout',204,{},token)
    await call('inspections',401,undefined,token)
  })
  await t.test('expiry and reset revoke access',async ()=>{
    const first = await login()
    await db.loginSession.updateMany({data:{expiresAt:new Date(0)}})
    await call('auth/session',401,undefined,first.token)
    const {token} = await login()
    const data = {code:await challenge('reset'),password:password+' changed'}
    await call('auth/reset',204,data)
    await call('auth/reset',400,data)
    await call('enquiries',401,undefined,token)
    await call('auth/login',401,{email,password})
    const fresh = await call('auth/login',200,{email,password:data.password})
    await call('auth/logout-all',204,{},fresh.token)
    await call('auth/session',401,undefined,fresh.token)
  })
  await t.test('sole owner, replay prevention and credential rotation',async ()=>{
    const path = 'auth/owner/login'
    const data = {email:owner.id,password}
    await call(path,401,data)
    await call(path,401,{...data,password:password+" wrong",otp:owner.otp.generate()})
    await call(path,401,{...data,email,otp:owner.otp.generate()})
    const full = {...data,otp:owner.otp.generate()}
    const {token} = await call(path,200,full)
    await call(path,401,full)
    await call('vehicles/1/availability',400,{},token,'PATCH')
    await db.$disconnect()
    assert.equal((await call('auth/session',200,undefined,token)).role,'owner')
    await call('auth/demo',404,{},token)
    Object.assign(owner,ownerConfig({...env,OWNER_TOTP_SECRET:new Secret({size:20}).base32}))
    await call('vehicles',401,undefined,token)
    await call('auth/login',429,data)
    assert.throws(()=>mailer({NODE_ENV:'production',LOCAL_AUTH_OUTBOX:'1'}))
  })
})

test('owner browser session survives refresh, rejects cross-site use and ends on logout',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'owner-browser-'))
  const config={url:'file:'+join(dir,'db')}
  const sql=createClient(config)
  await migrate(sql)
  const db=connect(config)
  const password='owner browser example password'
  const owner=ownerConfig({OWNER_EMAIL:'owner@example.org',OWNER_PASSWORD_HASH:await hashPassword(password),
    OWNER_TOTP_SECRET:new Secret({size:20}).base32})
  const server=createApp(db,undefined,{owner,ownerOnly:true}).listen(0,'127.0.0.1')
  t.after(async()=>{server.close();sql.close();await db.$disconnect();await rm(dir,{recursive:true,force:true})})
  await once(server,'listening')
  const base='http://127.0.0.1:'+server.address().port+'/api/v1/auth/'
  const headers={'Content-Type':'application/json','X-Owner-UI':'browser'}
  const login=await fetch(base+'owner/login',{method:'POST',headers,body:JSON.stringify({email:owner.id,password,otp:owner.otp.generate()})})
  assert.equal(login.status,200)
  assert.equal((await login.json()).token,undefined)
  const cookie=login.headers.get('set-cookie')
  for(const flag of ['__Host-dennis-owner=','Secure','HttpOnly','SameSite=Strict','Path=/']) assert.ok(cookie.includes(flag))
  assert.doesNotMatch(cookie,/Expires|Max-Age/)
  headers.cookie=cookie.split(';')[0]
  const check=async h=>(await fetch(base+'owner/session',{headers:h})).status
  assert.equal(await check(headers),200)
  assert.equal(await check(headers),200)
  const before=await db.loginSession.findFirst()
  assert.equal(await check({...headers,'X-Owner-Check':'passive'}),200)
  assert.equal(+(await db.loginSession.findFirst()).expiresAt,+before.expiresAt)
  assert.equal(await check({cookie:headers.cookie}),401)
  assert.equal(await check({...headers,'Sec-Fetch-Site':'cross-site'}),403)
  const logout=await fetch(base+'logout',{method:'POST',headers,body:'{}'})
  assert.equal(logout.status,204)
  assert.match(logout.headers.get('set-cookie'),/__Host-dennis-owner=;/)
  assert.equal(await check(headers),401)
})

test('owner transfer binds to current session, replaces credentials and invalidates old access',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'handover-'))
  const config={url:'file:'+join(dir,'db')}
  const sql=createClient(config)
  await migrate(sql)
  const db=connect(config)
  const password='Original password for test'
  const email='client@example.org'
  const owner=ownerConfig({OWNER_EMAIL:'original@example.org',OWNER_PASSWORD_HASH:await hashPassword(password),OWNER_TOTP_SECRET:new Secret({size:20}).base32})
  const server=createApp(db,undefined,{owner,ownerOnly:true}).listen(0,'127.0.0.1')
  t.after(async()=>{server.close();sql.close();await db.$disconnect();await rm(dir,{recursive:true,force:true})})
  await once(server,'listening')
  let cookie=''
  async function send(path,data,status){
    const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/v1/auth/owner/'+path,{method:data?'POST':'GET',
      headers:{'X-Owner-UI':'browser','Content-Type':'application/json',cookie},body:JSON.stringify(data)})
    assert.equal(r.status,status,path)
    if (r.headers.has('set-cookie')) cookie=r.headers.get('set-cookie').split(';')[0]
    if(status===200) return r.json()
  }
  await send('invite',{},401)
  await send('login',{email:owner.id,password,otp:owner.otp.generate()},200)
  const fresh=()=>db.ownerStep.updateMany({data:{step:0}})
  await fresh()
  const invite=()=>send('invite',{email,password,otp:owner.otp.generate()},200)
  const old=await invite()
  await send('cancel',{},204)
  const secret=new Secret({size:20}).base32
  const client=ownerConfig({OWNER_EMAIL:email,OWNER_PASSWORD_HASH:owner.passwordHash,OWNER_TOTP_SECRET:secret})
  const next={email,password:'New owner test passphrase',otp:client.otp.generate()}
  await send('claim',{...next,secret,code:old.code},400)
  await fresh()
  const {code}=await invite()
  await send('claim',{...next,secret,code,email:'wrong@example.org'},400)
  await send('claim',{...next,otp:client.otp.generate(),secret,code},204)
  await send('claim',{...next,secret,code},400)
  await send('session',undefined,401)
  await db.$disconnect()
  await fresh()
  await send('login',{email:owner.id,password,otp:owner.otp.generate()},401)
  await send('login',{...next,otp:client.otp.generate()},200)
  await send('session',undefined,200)
})
