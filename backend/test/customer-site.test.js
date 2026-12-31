import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {generateKeyPair,SignJWT} from 'jose'
import {createClient} from '@libsql/client'
import {migrate} from '../fixtures/local.js'
import {connect} from '../src/database.js'
import {createApp} from '../src/app.js'
import {googleProvider} from '../src/google.js'
import {customerHandler,customerApp} from '../src/customer-site.js'

test('customer origin, browser sessions, Google binding and email recovery',async t=>{
  assert.throws(()=>customerApp({}))
  const dir = await mkdtemp('/tmp/customer-')
  const config = {url:'file:'+dir+'/data.db'}
  const sql = createClient(config)
  await migrate(sql)
  const db = connect(config)
  const client = 'demo.apps.googleusercontent.com'
  const {publicKey,privateKey} = await generateKeyPair('RS256')
  let mail
  const app = createApp(db,undefined,{google:googleProvider(client,publicKey),customerHost:true,
    reservedEmail:'owner@example.com',deliver:async data=>{mail=data}})
  const server = createServer(customerHandler(()=>app)).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(async ()=>{server.close();await db.$disconnect();sql.close();await rm(dir,{recursive:true,force:true})})
  const call = async (path,status,data,cookie='',origin='https://dennisautomobiles.vercel.app')=>{
    const res = await fetch('http://127.0.0.1:'+server.address().port+'/api?customerPath='+path,
      {method:data?'POST':'GET',headers:{origin,cookie,'Content-Type':'application/json','X-Catalogue':'browser'},body:data?JSON.stringify(data):undefined})
    const body = await res.text()
    assert.equal(res.status,status,path+' '+body.slice(0,70))
    return {cookie:res.headers.getSetCookie().at(-1)?.split(';')[0],body:body.startsWith('{')?JSON.parse(body):null}
  }
  await call('auth/owner/login',404,{})
  await call('catalogue/owner',404)
  await call('auth/google/challenge',403,{},'','https://other.example')
  const challenge = await call('auth/google/challenge',200,{})
  const sign = (extras={},aud=client)=>new SignJWT({email_verified:true,email:'buyer@gmail.com',nonce:challenge.body.nonce,...extras})
    .setProtectedHeader({alg:'RS256'}).setSubject('1234').setAudience(aud).setIssuer('https://accounts.google.com')
    .setIssuedAt().setExpirationTime('5m').sign(privateKey)
  const login = (credential,status)=>call('auth/google',status,{credential},challenge.cookie)
  await login(await sign({},'wrong'),401)
  for (const extra of [{nonce:'wrong'},{email_verified:false},{email:'owner@example.com'}])
    await login(await sign(extra),401)
  const credential = await sign()
  const google = await login(credential,200)
  assert.equal(google.body.token,undefined)
  assert.equal((await call('auth/session',200,null,google.cookie)).body.profile.email,'buyer@gmail.com')
  await login(credential,401)
  await call('auth/logout',204,{},google.cookie)
  await call('auth/session',401,null,google.cookie)
  const email = 'local@example.com',password='a long test password'
  await call('auth/email',202,{email,purpose:'register'})
  await call('auth/register',204,{code:mail.code,name:'Customer',password})
  const account = await call('auth/login',200,{email,password})
  await call('auth/session',200,null,account.cookie)
  await call('auth/email',202,{email,purpose:'reset'})
  await call('auth/reset',204,{code:mail.code,password:password+' updated'})
  await call('auth/session',401,null,account.cookie)
})
