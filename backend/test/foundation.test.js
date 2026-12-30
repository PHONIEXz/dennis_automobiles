import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { createClient } from '@libsql/client'
import { connect, settings } from '../src/database.js'
import { createApp } from '../src/app.js'

test('incomplete configuration fails closed', () => {
  assert.throws(() => settings({}))
  assert.throws(() => settings({ TURSO_DATABASE_URL:'libsql://demo.turso.io' }))
  assert.throws(() => settings({ TURSO_AUTH_TOKEN:'sample', DATABASE_URL:'file:dev.db' }))
})

test('isolated libSQL migration, persistence, constraints and rollback', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dennis-'))
  const config = settings({ DATABASE_URL: 'file:' + join(dir, 'test.db') })
  const sql = createClient(config)
  const db = connect(config)
  const server = createApp(db).listen(0,'127.0.0.1')
  t.after(async () => {
    server.close()
    await db.$disconnect()
    sql.close()
    await rm(dir, {recursive:true, force:true})
  })
  await once(server,'listening')
  const get = path => fetch('http://127.0.0.1:' + server.address().port + path)
  assert.equal((await get('/health')).status,200)
  assert.equal((await get('/ready')).status,503)
  assert.equal((await get('/vehicles')).status,404)
  const migration = new URL('../prisma/migrations/0001_foundation/migration.sql', import.meta.url)
  await sql.executeMultiple(await readFile(migration,'utf8'))
  assert.equal((await get('/ready')).status,200)

  const data = { make:'Toyota', model:'Corolla', year:2015, condition:'FOREIGN_USED',
    bodyType:'Sedan', state:'LAGOS', town:'Lekki', priceNaira:12000000n }
  const vehicle = await db.vehicle.create({data})
  assert.equal(vehicle.status,'DRAFT')
  const vehicleId = vehicle.id
  const enquiry = {senderName:'Demo',contact:'sample@example.com',message:'Inspection?'}
  await db.enquiry.create({data:enquiry})
  await db.enquiry.create({data:{...enquiry,vehicleId}})
  await db.$disconnect()
  const stored = await db.vehicle.findUniqueOrThrow({where:{id:vehicleId},include:{enquiries:true}})
  assert.equal(stored.priceNaira,data.priceNaira)
  assert.equal(stored.enquiries.length,1)
  await assert.rejects(db.enquiry.create({data:{...enquiry,vehicleId:'missing'}}))
  await assert.rejects(db.vehicle.create({data:{...data,priceNaira:-1n}}))
  await assert.rejects(db.$transaction(async tx => {
    await tx.vehicle.create({data})
    await tx.vehicle.create({data:{...data,id:vehicleId}})
  }), {code:'P2002'})
  assert.equal(await db.vehicle.count(),1)

  const customer = await db.customer.create({data:{name:'Demo',email:enquiry.contact}})
  const customerId = customer.id
  const request = {customerId,vehicle:'Corolla',retryKey:'sample',budgetNaira:15000000n,
    state:'LAGOS',channel:'Email',contact:enquiry.contact,consentAt:new Date()}
  const {id:requestId} = await db.vehicleRequest.create({data:request})
  await assert.rejects(db.vehicleRequest.create({data:request}),{code:'P2002'})
  const match = {requestId,customerId,vehicleId}
  await db.proposal.create({data:match})
  await db.inspection.create({data:{...match,preferredAt:new Date(),area:'Lekki',channel:'Email'}})
  assert.equal(await db.inspection.count(),1)
})
