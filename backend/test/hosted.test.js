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
    const tables = await sql.execute("SELECT name FROM sqlite_master WHERE type='table'")
    for (const name of ['Vehicle','VehicleMedia','Customer','Enquiry','VehicleRequest','RequestEvent','Proposal','Inspection']) {
      assert.ok(tables.rows.some(row => row.name === name), 'Missing table ' + name)
    }
  } finally {
    sql.close()
  }
}

async function probe(config) {
  const db = connect(config)
  const reader = connect(config)
  const id = crypto.randomUUID()
  const data = { id, make:'Sample', model:'Probe', year:2020, condition:'BRAND_NEW',
    state:'LAGOS', town:'Lekki', bodyType:'SUV', priceNaira:10000000n }
  const where = { id }
  let inserted = false
  try {
    await db.vehicle.create({data})
    inserted = true
    const saved = await reader.vehicle.findUniqueOrThrow({where})
    assert.equal(saved.priceNaira,data.priceNaira)
    assert.equal(saved.status,'DRAFT')
    const secondId = crypto.randomUUID()
    await assert.rejects(db.$transaction(async tx => {
      await tx.vehicle.create({data:{...data,id:secondId}})
      await tx.vehicle.create({data})
    }), {code:'P2002'})
    assert.equal(await reader.vehicle.findUnique({where:{id:secondId}}),null)
  } finally {
    try {
      if (inserted) {
        await db.vehicle.delete({where})
        assert.equal(await reader.vehicle.findUnique({where}),null)
      }
    } finally {
      await Promise.all([db.$disconnect(),reader.$disconnect()])
    }
  }
}

test('rehearse sandbox migration, repeat run, persistence and cleanup locally', async t => {
  const dir = await mkdtemp(join(tmpdir(),'dennis-probe-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const config = settings({DATABASE_URL:'file:'+join(dir,'sandbox.db')})
  await prepare(config,true)
  await prepare(config,true)
  await probe(config)
})

test('hosted Turso persistence, duplicate rejection and rollback', {skip: process.env.RUN_TURSO_TEST !== 'yes'}, async () => {
  const config = settings({
    TURSO_DATABASE_URL: process.env.TEST_TURSO_URL,
    TURSO_AUTH_TOKEN: process.env.TEST_TURSO_TOKEN
  })
  assert.ok(new URL(config.url).hostname.startsWith('dennis-automobiles-test-'), 'Expected a Dennis test database')
  config.url = config.url.replace('libsql:', 'https:')
  await prepare(config,process.env.INIT_TURSO_TEST === 'yes')
  await probe(config)
})
