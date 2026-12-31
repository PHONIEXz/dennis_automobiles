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
