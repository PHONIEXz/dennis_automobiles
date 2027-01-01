import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync,backup} from 'node:sqlite'
import {mkdtemp,rm,copyFile} from 'node:fs/promises'
import {createClient} from '@libsql/client'
import {migrate} from '../fixtures/local.js'
import {connect} from '../src/database.js'
import {provision} from '../src/production-db.js'

test('restore a consistent snapshot into an isolated database and verify app reads and writes',async t=>{
  const dir=await mkdtemp('/tmp/recovery-')
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const source=dir+'/source.db', restored=dir+'/restored.db'
  const sql=createClient({url:'file:'+source})
  try { await migrate(sql) } finally {sql.close()}
  const live=new DatabaseSync(source)
  try {
    live.exec("INSERT INTO Customer(id,name,email) VALUES ('sample','Sample','sample@example.org'); INSERT INTO Receipt(customerId,key) VALUES ('sample','Support-ticket-1')")
    await backup(live,dir+'/snapshot.db')
    live.exec("DELETE FROM Customer WHERE id='sample'")
    assert.equal(live.prepare('SELECT count(*) n FROM Receipt').get().n,0)
  } finally {live.close()}
  await copyFile(dir+'/snapshot.db',restored)
  const config={url:'file:'+restored}
  const check=createClient(config)
  try {
    assert.equal((await check.execute('PRAGMA integrity_check')).rows[0][0],'ok')
    assert.equal((await check.execute('PRAGMA foreign_key_check')).rows.length,0)
    assert.equal(await provision(check),'verified')
  } finally {check.close()}
  const db=connect(config)
  try {
    const row=await db.customer.findUniqueOrThrow({where:{id:'sample'},include:{receipts:true}})
    assert.equal(row.receipts[0].key,'Support-ticket-1')
    await db.customer.update({where:{id:'sample'},data:{name:'Recovered'}})
    assert.equal((await db.customer.findFirst()).name,'Recovered')
  } finally {await db.$disconnect()}
})
