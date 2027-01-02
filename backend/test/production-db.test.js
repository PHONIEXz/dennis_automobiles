import test from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@libsql/client'
import { provision,production } from '../src/production-db.js'

test('production setup rejects wrong host and missing credentials',async ()=>{
  await assert.rejects(production({}))
  await assert.rejects(production({TURSO_DATABASE_URL:'libsql://test.turso.io',TURSO_AUTH_TOKEN:'example'}))
})
test('empty database, repeat verification and unexpected schema',async t=>{
  const db = createClient({url:'file::memory:'})
  t.after(()=>db.close())
  assert.equal(await provision(db),'initialised')
  assert.equal(await provision(db),'verified')
  assert.equal((await db.execute('SELECT count(*) AS n FROM Vehicle')).rows[0].n,0)
  await db.execute('CREATE TABLE unrelated (id INTEGER)')
  await assert.rejects(provision(db),/Unexpected/)
  await db.execute('SELECT * FROM unrelated')
})

for (const prefix of [3,4,5,6,7,8,9,10,11,12,13,14,15,16]) test('reporting upgrade preserves customers from migration '+prefix,async t=>{
  const db = createClient({url:'file::memory:'})
  t.after(()=>db.close())
  const {readFile} = await import('node:fs/promises')
  for (const name of ['0001_foundation','0002_auth','0003_catalogue','0004_accounts','0005_sales','0006_fulfilment','0007_views','0008_operations','0009_recent','0010_receipts','0011_replies','0012_samples','0013_handover','0014_delivery','0015_reference_photos','0016_order_messages'].slice(0,prefix))
    await db.executeMultiple(await readFile(new URL('../prisma/migrations/'+name+'/migration.sql',import.meta.url),'utf8'))
  await db.execute("INSERT INTO Customer(id,name,email) VALUES ('existing','Buyer','buyer@example.com')")
  if(prefix>=12) await db.execute('INSERT INTO HiddenSample(id) VALUES (9)')
  assert.equal(await provision(db),'upgraded')
  if(prefix>=12) assert.equal((await db.execute('SELECT id FROM HiddenSample')).rows[0].id,9)
  assert.equal(await provision(db),'verified')
  assert.equal((await db.execute('SELECT name FROM Customer')).rows[0].name,'Buyer')
})
