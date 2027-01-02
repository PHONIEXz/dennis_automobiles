import {ownerConfig,hashPassword} from '../src/auth.js'
import {Secret} from 'otpauth'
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
  const app = createApp(db,undefined,{google:googleProvider(client,publicKey),customerHost:true,allowSamples:true,
    reservedEmail:'owner@example.com',deliver:async data=>{mail=data}})
  const server = createServer(customerHandler(()=>app)).listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(async ()=>{server.close();await db.$disconnect();sql.close();await rm(dir,{recursive:true,force:true})})
  const call = async (path,status,data,cookie='',origin='https://dennisautomobiles.vercel.app',method=data?'POST':'GET')=>{
    const res = await fetch('http://127.0.0.1:'+server.address().port+'/api?customerPath='+path,
      {method,headers:{origin,cookie,'Idempotency-Key':crypto.randomUUID(),'Content-Type':'application/json','X-Catalogue':'browser'},body:data?JSON.stringify(data):undefined})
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
  const restricted = await login(await sign({email:'Owner@example.com'}),403)
  assert.equal(restricted.body.code,'OWNER_ACCOUNT')
  assert.equal(restricted.cookie,undefined)
  assert.equal(await db.customer.count(),0)
  assert.equal(await db.loginSession.count(),0)
  for (const extra of [{nonce:'wrong'},{email_verified:false},{email:'owner@example.com',nonce:'wrong'}])
    await login(await sign(extra),401)
  const credential = await sign()
  const google = await login(credential,200)
  assert.equal(google.body.token,undefined)
  assert.equal((await call('auth/session',200,null,google.cookie)).body.profile.email,'buyer@gmail.com')
  assert.equal((await call('auth/security',200,null,google.cookie)).body.google,true)
  await call('auth/password',403,{},google.cookie)
  await login(credential,401)
  await call('auth/logout',204,{},google.cookie)
  await call('auth/session',401,null,google.cookie)
  const email = 'local@example.com',password='a long test password'
  await call('auth/email',202,{email,purpose:'register'})
  await call('auth/register',204,{code:mail.code,name:'Customer',password})
  const account = await call('auth/login',200,{email,password})
  await call('auth/session',200,null,account.cookie)
  // Share a disposable database between the cookie-based storefront and MFA owner API.
  const owner = ownerConfig({OWNER_EMAIL:'owner@example.com',OWNER_PASSWORD_HASH:await hashPassword(password),
    OWNER_TOTP_SECRET:new Secret({size:20}).base32})
  const admin = createApp(db,undefined,{owner,ownerOnly:true}).listen(0,'127.0.0.1')
  t.after(()=>admin.close())
  await once(admin,'listening')
  let bearer
  async function staff(path,data) {
    const res = await fetch('http://127.0.0.1:'+admin.address().port+'/api/v1/'+path,{
      method:!data?'GET':bearer?'PATCH':'POST',body:JSON.stringify(data),
      headers:{'Content-Type':'application/json',...(bearer?{Authorization:'Bearer '+bearer}:{})}})
    assert.equal(res.status,200,path)
    return res.json()
  }
  bearer = (await staff('auth/owner/login',{email:owner.id,password,otp:owner.otp.generate()})).token
  await call('account/customers',404,null,account.cookie)
  await call('account',401)
  const details = {name:'Ayo',phone:'08012345678',address:'Lekki',state:'Lagos'}
  await call('account/profile',400,{...details,email:'changed@example.com'},account.cookie)
  await call('account/profile',200,details,account.cookie)
  await call("account/favourites",200,{listing:12,saved:true},account.cookie)
  await call("account/favourites",200,{listing:12,saved:false},account.cookie)
  const favourite = {listing:2,saved:true}
  await call('account/favourites',404,{listing:'unknown',saved:true},account.cookie)
  await call('account/favourites',200,favourite,account.cookie)
  await call('account/favourites',200,favourite,account.cookie)
  const second = await call('auth/login',200,{email,password})
  const persisted = (await call('account',200,null,second.cookie)).body
  assert.deepEqual(persisted.saved,[2])
  assert.equal(persisted.details.address,'Lekki')
  const alternate = await call('auth/google/challenge',200,{})
  const other = await call('auth/google',200,{credential:await sign({nonce:alternate.body.nonce})},alternate.cookie)
  assert.deepEqual((await call('account',200,null,other.cookie)).body,{recent:[],returning:false,saved:[],details:{}})
  await call('account/profile',400,{...details,customerId:'another'},other.cookie)
  for (let listing=1;listing<=9;listing++) await call('account/recent',200,{listing},account.cookie)
  await call('account/recent',200,{listing:6},account.cookie)
  assert.deepEqual((await call('account',200,null,second.cookie)).body.recent,[6,9,8,7,5,4,3,2])
  assert.deepEqual((await call('account',200,null,other.cookie)).body.recent,[])
  await call('account/recent',200,{clear:true},second.cookie)
  assert.deepEqual((await call('account',200,null,account.cookie)).body.recent,[])
  const directory = (await staff('account/customers?page=1')).items
  const row = directory.find(item=>item.email===email)
  assert.equal(row.name,'Ayo')
  assert.equal(row.profile.phone,details.phone)
  assert.equal(row.profile.address,undefined)
  assert.equal(row.passwordHash,undefined)
  await call('account/favourites',200,{...favourite,saved:false},account.cookie)
  assert.deepEqual((await call('account',200,null,second.cookie)).body.saved,[])
  const security=(await call('auth/security',200,null,account.cookie)).body
  assert.equal(security.others,1)
  assert.equal(security.digest,undefined)
  await call('auth/logout-others',204,{},account.cookie)
  await call('auth/security',401,null,second.cookie)
  await call('auth/security',200,null,other.cookie)
  assert.equal((await call('auth/security',200,null,account.cookie)).body.others,0)
  const submit = async (path,data)=>(await call(path,201,data,account.cookie)).body
  const history = async path=>(await call(path,200,null,account.cookie)).body.items[0]
  const message = '[Sample reference: Toyota Corolla] Please find a similar car'
  const enquiry = await submit('enquiries',{message,name:'Customer',email})
  assert.equal((await staff('enquiries')).items[0].message,message)
  await staff('enquiries/'+enquiry.id,{action:'reply',version:0,message:'We can source this model.'})
  assert.equal((await history('enquiries')).replies[0].body,'We can source this model.')
  await call('enquiries/'+enquiry.id,200,{action:'reply',version:1,message:'Please proceed'},account.cookie,undefined,'PATCH')
  assert.equal((await staff('enquiries')).items[0].replies[1].body,'Please proceed')
  await staff('enquiries/'+enquiry.id,{status:'resolved'})
  assert.ok((await history('enquiries')).resolvedAt)
  const car = await db.vehicle.create({data:{make:'Toyota',model:'Corolla',year:2020,bodyType:'Sedan',
    priceNaira:10000000n,condition:'FOREIGN_USED',state:'LAGOS',town:'Lekki',status:'AVAILABLE',collections:'{"groups":[]}'}})
  const sourcing = await submit('vehicle-requests',{vehicle:'Toyota Corolla',state:'LAGOS',budgetNaira:'15000000',
    channel:'WhatsApp',contact:'08012345678',consent:true})
  const path = 'vehicle-requests/'+sourcing.id
  assert.equal((await staff('vehicle-requests')).items[0].id,sourcing.id)
  await staff(path,{action:'source',followUpAt:new Date(Date.now()+86400000).toISOString()})
  await staff(path,{action:'propose',vehicleId:car.id})
  assert.equal((await call(path,200,null,account.cookie)).body.matches[0].id,car.id)
  const booking = await submit('inspections',{vehicleId:car.id,requestId:sourcing.id,area:'Lekki',
    date:new Date(Date.now()+3*86400000).toISOString().slice(0,10),time:'Morning',channel:'Email'})
  assert.equal((await staff('inspections')).items[0].id,booking.id)
  await staff('inspections/'+booking.id,{action:'confirm'})
  assert.equal((await history('inspections')).status,'CONFIRMED')
  await call('auth/email',202,{email,purpose:'reset'})
  await call('auth/reset',204,{code:mail.code,password:password+' updated'})
  await call('auth/session',401,null,account.cookie)
  const fresh=await call('auth/login',200,{email,password:password+' updated'})
  const parallel=await call('auth/login',200,{email,password:password+' updated'})
  const update={current:password+' updated',password:password+' new'}
  await call('auth/password',403,{...update,current:password},fresh.cookie)
  await call('auth/password',400,{...update,password:update.current},fresh.cookie)
  await call('auth/password',204,update,fresh.cookie)
  await call('auth/session',401,null,parallel.cookie)
  await call('auth/session',401,null,fresh.cookie)
  await call('auth/login',401,{email,password:update.current})
  const last=await call('auth/login',200,{email,password:update.password})
  const {id:customerId}=await db.customer.findUnique({where:{email}})
  await call('auth/deletion-code',409,{},last.cookie)
  await staff('inspections/'+booking.id,{action:'cancel'})
  await call('account/recent',200,{listing:2},last.cookie)
  await call('support',200,{subject:'Delete this',message:'Private text'},last.cookie)
  const completed=await db.saleRequest.create({data:{customerId,id:'past',kind:'orders',vehicleId:car.id,
    intent:'private',whatsappConsent:true,messages:{create:{body:'private',author:'Buyer'}},title:'Toyota',status:'COMPLETED',price:10000000n,phone:'08012345678',address:'Lekki',events:{create:{stage:'delivered',note:'Private'}}}})
  await call('auth/deletion-code',204,{},last.cookie)
  assert.equal(mail.purpose,'delete')
  const confirm={code:mail.code,confirm:'DELETE'}
  await call('auth/delete-account',400,confirm,other.cookie)
  await call('auth/delete-account',400,{...confirm,confirm:'no'},last.cookie)
  await call('auth/delete-account',204,confirm,last.cookie)
  await call('auth/session',401,null,last.cookie)
  assert.equal(await db.customer.findUnique({where:{email}}),null)
  for (const model of ['customerProfile','loginSession','ticket','enquiry','recentView','inspection','vehicleRequest','proposal'])
    assert.equal(await db[model].count({where:{customerId}}),0,model)
  assert.equal(await db.enquiryReply.count({where:{enquiryId:enquiry.id}}),0)
  const archived=await db.saleRequest.findUnique({where:{id:'past'},include:{events:true}})
  assert.equal(archived.intent,null)
  assert.equal(archived.whatsappConsent,false)
  assert.equal(await db.orderMessage.count({where:{saleId:'past'}}),0)
  assert.equal(archived.phone,'')
  assert.equal(archived.address,null)
  assert.equal(archived.events.length,0)
  assert.equal(+archived.updatedAt,+completed.updatedAt)
  await call('auth/security',200,null,other.cookie)
  await call('auth/deletion-code',204,{},other.cookie)
  await call('auth/delete-account',204,{code:mail.code,confirm:'DELETE'},other.cookie)
  assert.equal((await staff('account/customers')).items.length,0)
})
