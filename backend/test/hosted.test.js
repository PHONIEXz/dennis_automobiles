import { migrateAuth,probeAuth } from '../fixtures/sandbox-auth.js'
import { duplicate } from '../src/constraints.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient } from '@libsql/client'
import { connect, settings } from '../src/database.js'

const migration = new URL('../prisma/migrations/0001_foundation/migration.sql', import.meta.url)

async function prepare(config, initialise) {
  const sql = createClient(config)
  try {
    const { rows } = await sql.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
    if (rows.length === 0 && initialise) {
      const script = await readFile(migration, 'utf8')
      await sql.executeMultiple('BEGIN IMMEDIATE;\n' + script + '\nCOMMIT;')
    }
    const fields = (await sql.execute('PRAGMA table_info("Vehicle")')).rows.map(r=>r.name)
    if (!fields.includes('collections') && initialise && fields.includes('make') && !fields.includes('featured')) {
      const script = await readFile(new URL('../prisma/migrations/0003_catalogue/migration.sql',import.meta.url),'utf8')
      await sql.executeMultiple('BEGIN IMMEDIATE;\n'+script+'\nCOMMIT;')
    }
    const tables = await sql.execute("SELECT name FROM sqlite_master WHERE type='table'")
    if (initialise && !tables.rows.some(row=>row.name==="SaleRequest")) {
      const sales = await readFile(new URL("../prisma/migrations/0005_sales/migration.sql",import.meta.url),"utf8")
      await sql.executeMultiple("BEGIN IMMEDIATE;"+sales+"COMMIT;")
    }
    if (initialise && !tables.rows.some(row=>row.name==="OrderEvent")) {
      const events = await readFile(new URL("../prisma/migrations/0006_fulfilment/migration.sql",import.meta.url),"utf8")
      await sql.executeMultiple("BEGIN IMMEDIATE;"+events+"COMMIT;")
    }
    if (initialise && !tables.rows.some(row=>row.name==="OwnerActivity")) {
      const script=await readFile(new URL("../prisma/migrations/0008_operations/migration.sql",import.meta.url),"utf8")
      await sql.executeMultiple("BEGIN IMMEDIATE;"+script+"COMMIT;")
    }
    if (initialise && !tables.rows.some(row=>row.name==="OwnerIdentity")) {
      const script=await readFile(new URL("../prisma/migrations/0013_handover/migration.sql",import.meta.url),"utf8")
      await sql.executeMultiple("BEGIN IMMEDIATE;"+script+"COMMIT;")
    }
    for (const name of ['Vehicle','VehicleMedia','Customer','Enquiry','VehicleRequest','RequestEvent','Proposal','Inspection']) {
      assert.ok(tables.rows.some(row => row.name === name), 'Missing table ' + name)
    }
  } finally {
    sql.close()
  }
}

async function withProbeRecords(config, check) {
  const ids = [crypto.randomUUID(), crypto.randomUUID()]
  const db = connect(config)
  const reader = connect(config)
  try {
    await check(db, reader, ids)
  } finally {
    try {
      // Include both IDs even if a write succeeded but its acknowledgement was lost.
      const where = {id:{in:ids}}
      await db.vehicle.deleteMany({where})
      assert.equal(await reader.vehicle.count({where}),0)
    } finally {
      await Promise.all([db.$disconnect(),reader.$disconnect()])
    }
  }
}

async function probe(config) {
  await withProbeRecords(config, async (db, reader, [id, secondId]) => {
    const data = { id, make:'Sample', model:'Probe', year:2020, condition:'BRAND_NEW',
      state:'LAGOS', town:'Lekki', bodyType:'SUV', priceNaira:10000000n }
    const where = { id }
    await db.vehicle.create({data})
    const saved = await reader.vehicle.findUniqueOrThrow({where})
    assert.equal(saved.priceNaira,data.priceNaira)
    assert.equal(saved.status,'DRAFT')
    await assert.rejects(db.$transaction(async tx => {
      await tx.vehicle.create({data:{...data,id:secondId}})
      await tx.vehicle.create({data})
    }), error=>duplicate(error,'Vehicle.id'))
    assert.equal(await reader.vehicle.findUnique({where:{id:secondId}}),null)
  })
}

test('rehearse sandbox migration, repeat run, persistence and cleanup locally', async t => {
  const dir = await mkdtemp(join(tmpdir(),'dennis-probe-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const config = settings({DATABASE_URL:'file:'+join(dir,'sandbox.db')})
  await prepare(config,true)
  await prepare(config,true)
  await probe(config)
  await migrateAuth(config,config.url.startsWith("file:") || process.env.INIT_TURSO_TEST==="yes")
  await migrateAuth(config,false)
  await probeAuth(config)
})

test('failed checks remove both probe drafts and preserve unrelated vehicles', async t => {
  const dir = await mkdtemp(join(tmpdir(),'dennis-cleanup-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const config = settings({DATABASE_URL:'file:'+join(dir,'test.db')})
  await prepare(config,true)
  const db = connect(config)
  try {
    const data = {make:'Sample', model:'Cleanup', year:2020, condition:'BRAND_NEW',
      state:'LAGOS', town:'Lekki', bodyType:'SUV', priceNaira:10000000n}
    const original = await db.vehicle.create({data})
    await assert.rejects(withProbeRecords(config, async (writer, _reader, ids) => {
      for (const id of ids) await writer.vehicle.create({data:{...data,id}})
      throw new Error('Simulated failure after both writes')
    }), /Simulated failure after both writes/)
    assert.deepEqual(await db.vehicle.findMany({select:{id:true}}), [{id:original.id}])
  } finally {
    await db.$disconnect()
  }
})

test('hosted Turso persistence, rollback, auth migration, customer reset and owner MFA', {skip: process.env.RUN_TURSO_TEST !== 'yes'}, async () => {
  const config = settings({
    TURSO_DATABASE_URL: process.env.TEST_TURSO_URL,
    TURSO_AUTH_TOKEN: process.env.TEST_TURSO_TOKEN
  })
  assert.ok(new URL(config.url).hostname.startsWith('dennis-automobiles-test-'), 'Expected a Dennis test database')
  config.url = config.url.replace('libsql:', 'https:')
  await prepare(config,process.env.INIT_TURSO_TEST === 'yes')
  await probe(config)
  await migrateAuth(config,config.url.startsWith("file:") || process.env.INIT_TURSO_TEST==="yes")
  await migrateAuth(config,false)
  await probeAuth(config)
})

test('recognise the hosted duplicate error only for the intended columns',()=>{
  const remote = {
    name:'DriverAdapterError',
    cause:{originalMessage:'SQLITE_CONSTRAINT: SQLite error: UNIQUE constraint failed: Vehicle.id'}
  }
  assert.equal(duplicate(remote,'Vehicle.id'),true)
  assert.equal(duplicate(remote,'Enquiry.id'),false)
  assert.equal(duplicate(new Error('connection failed'),'Vehicle.id'),false)
  assert.equal(duplicate({code:'P2002'},'Vehicle.id'),true)
})
