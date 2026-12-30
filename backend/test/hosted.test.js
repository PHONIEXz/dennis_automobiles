import test from 'node:test'
import assert from 'node:assert/strict'
import { connect, settings } from '../src/database.js'

// Explicitly opt in with dedicated test credentials for a migrated sandbox.
test('hosted Turso write, read and rollback', { skip: process.env.RUN_TURSO_TEST !== 'yes' }, async t => {
  const db = connect(settings({
    TURSO_DATABASE_URL: process.env.TEST_TURSO_URL,
    TURSO_AUTH_TOKEN: process.env.TEST_TURSO_TOKEN
  }))
  t.after(() => db.$disconnect())
  const rollback = new Error('Rollback probe')
  const id = crypto.randomUUID()
  await assert.rejects(db.$transaction(async tx => {
    await tx.vehicle.create({data:{
      id, make:'Sample', model:'Probe', year:2020, condition:'BRAND_NEW',
      state:'LAGOS', town:'Lekki', bodyType:'SUV', priceNaira:10000000n
    }})
    assert.equal((await tx.vehicle.findUniqueOrThrow({where:{id}})).priceNaira,10000000n)
    throw rollback
  }), error => error === rollback)
  assert.equal(await db.vehicle.findUnique({where:{id}}), null)
})
