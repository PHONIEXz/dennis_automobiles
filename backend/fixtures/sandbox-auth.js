import { readFile } from 'node:fs/promises'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { Secret } from 'otpauth'
import { createClient } from '@libsql/client'
import { connect } from '../src/database.js'
import { createApp } from '../src/app.js'
import { ownerConfig,hashPassword } from '../src/auth.js'

export async function migrateAuth(config,initialise) {
  const sql = createClient(config)
  try {
    const columns = async table=>(await sql.execute('PRAGMA table_info("'+table+'")')).rows.map(r=>r.name)
    const customer = await columns('Customer')
    assert.ok(customer.includes('email'))
    const expected = {
      LoginSession:['digest','customerId','ownerVersion','expiresAt'],
      EmailCode:['digest','email','purpose','expiresAt'],
      OwnerStep:['version','step']
    }
    if (!customer.includes('passwordHash')) {
      assert.ok(initialise,'Authentication migration requires explicit initialisation')
      for (const table of Object.keys(expected)) assert.deepEqual(await columns(table),[])
      // This disposable sandbox must have no customer data to back up.
      assert.equal((await sql.execute('SELECT count(*) AS n FROM Customer')).rows[0].n,0,
        'Back up existing customers and review the migration manually')
      const script = await readFile(new URL('../prisma/migrations/0002_auth/migration.sql',import.meta.url),'utf8')
      await sql.executeMultiple('BEGIN IMMEDIATE;\n'+script+'\nCOMMIT;')
    }
    assert.ok((await columns('Customer')).includes('passwordHash'))
    for (const [table,fields] of Object.entries(expected)) assert.deepEqual(await columns(table),fields)
    assert.equal((await sql.execute('PRAGMA foreign_key_check')).rows.length,0)
  } finally {
    sql.close()
  }
}

export async function probeAuth(config) {
  const password = randomUUID()
  const email = randomUUID()+'@example.com'
  const ownerPassword = randomUUID()
  const owner = ownerConfig({OWNER_EMAIL:randomUUID()+'@example.com',
    OWNER_PASSWORD_HASH:await hashPassword(ownerPassword),OWNER_TOTP_SECRET:new Secret({size:20}).base32})
  const db = connect(config)
  let receive
  const server = createApp(db,undefined,{owner,deliver:message=>receive(message)}).listen(0,'127.0.0.1')
  async function call(path,status,body,token,method=body?'POST':'GET') {
    const headers = {'Content-Type':'application/json'}
    if (token) headers.Authorization='Bearer '+token
    const response = await fetch('http://127.0.0.1:'+server.address().port+'/api/v1/'+path,
      {headers,method,body:JSON.stringify(body),signal:AbortSignal.timeout(20000)})
    assert.equal(response.status,status,path+' returned '+response.status)
    if (status===200) return response.json()
    await response.text()
  }
  async function challenge(purpose) {
    const mail = new Promise(resolve=>{receive=resolve})
    await call('auth/email',202,{email,purpose})
    let timer
    try {
      return await Promise.race([mail,new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(new Error('Email code timeout')),15000)
      })])
    } finally { clearTimeout(timer) }
  }
  try {
    await once(server,'listening')
    const {code} = await challenge('register')
    await call('auth/register',204,{code,password,name:'Sandbox buyer'})
    await call('auth/register',400,{code,password,name:'Sandbox buyer'})
    const buyer = await call('auth/login',200,{email,password})
    await db.$disconnect()
    assert.equal((await call('auth/session',200,undefined,buyer.token)).role,'customer')
    await call('vehicles',200,undefined,buyer.token)
    await call('vehicles/probe/availability',403,{},buyer.token,'PATCH')
    const reset = await challenge('reset')
    await call('auth/reset',204,{code:reset.code,password:randomUUID()})
    await call('auth/session',401,undefined,buyer.token)
    const credentials = {email:owner.id,password:ownerPassword}
    await call('auth/owner/login',401,credentials)
    const remaining = 30000-Date.now()%30000
    if (remaining<5000) await new Promise(resolve=>setTimeout(resolve,remaining+50))
    const full = {...credentials,otp:owner.otp.generate()}
    const admin = await call('auth/owner/login',200,full)
    await call('auth/owner/login',401,full)
    assert.equal((await call('auth/session',200,undefined,admin.token)).role,'owner')
    await call('auth/logout',204,{},admin.token)
    await call('vehicles',401,undefined,admin.token)
  } finally {
    server.close()
    try {
      await db.loginSession.deleteMany({where:{ownerVersion:owner.version}})
      await db.ownerStep.deleteMany({where:{version:owner.factor}})
      await db.emailCode.deleteMany({where:{email}})
      const row = await db.customer.findUnique({where:{email}})
      if (row) {
        await db.loginSession.deleteMany({where:{customerId:row.id}})
        await db.customer.delete({where:{id:row.id}})
      }
      assert.equal(await db.customer.count({where:{email}}),0)
    } finally { await db.$disconnect() }
  }
}
