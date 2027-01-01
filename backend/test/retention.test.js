import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {createClient} from '@libsql/client'
import {migrate} from '../fixtures/local.js'
import {connect} from '../src/database.js'
import {retention} from '../src/retention.js'

test('retention previews counts and protects open and boundary records',async t=>{
  const dir=await mkdtemp('/tmp/retention-')
  const config={url:'file:'+dir+'/data.db'}
  const sql=createClient(config)
  await migrate(sql)
  const db=connect(config)
  t.after(async()=>{await db.$disconnect();sql.close();await rm(dir,{recursive:true,force:true})})
  const date='2020-01-01'
  for (const resolvedAt of [null,new Date(date),new Date('2019-12-31')])
    await db.enquiry.create({data:{resolvedAt,senderName:'Test',contact:'test@example.org',message:'Test'}})
  await assert.rejects(retention(db,'2999-01-01',true))
  const counts=await retention(db,date)
  assert.equal(counts.enquiry,1)
  assert.equal(await db.enquiry.count(),3)
  assert.deepEqual(await retention(db,date,true),counts)
  assert.equal(await db.enquiry.count(),2)
  assert.equal((await retention(db,date)).enquiry,0)
})
