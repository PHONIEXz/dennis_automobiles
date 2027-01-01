// Run explicitly from the two Vercel projects on the same commit, never on startup.
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {r2} from '../src/catalogue.js'
import {connect,settings} from '../src/database.js'
import {randomUUID} from 'node:crypto'

const env=process.env
const action=process.argv[2]
assert.ok(['stage','read','clean'].includes(action))
assert.equal(env.VERCEL_PROJECT_ID,action==='read'?'prj_93Ytwb9AMq7QA9IjwH2OI8tTyLBG':'prj_uIpE7aAsNDM9oYNZcz5B9RDRIN57')
assert.match(env.VERCEL_GIT_COMMIT_SHA,/^[a-f0-9]{40}$/)
const store=r2(env)
const keys=Array.from({length:6},(_,position)=>'checks/gallery-'+env.VERCEL_GIT_COMMIT_SHA+'/'+position+'.webp')
async function cleanup() {
  await Promise.all(keys.map(key=>store.remove(key)))
  console.log('Gallery cleanup passed')
}
async function database() {
  const config=settings(env)
  const db=connect({...config,url:config.url.replace('libsql:','https:')})
  const id=randomUUID()
  const rollback=new Error('intentional rollback')
  try {
    await assert.rejects(db.$transaction(async tx=>{
      await tx.vehicle.create({data:{id,make:'Private',model:'Check',year:2025,bodyType:'SUV',
        condition:'FOREIGN_USED',state:'LAGOS',town:'Test',priceNaira:1000000n,status:'DRAFT',collections:'{"groups":[]}'}})
      await tx.vehicleMedia.createMany({data:keys.map((objectKey,position)=>({objectKey,position,vehicleId:id,caption:String(position)}))})
      const rows=await tx.vehicleMedia.findMany({where:{vehicleId:id},orderBy:{position:'asc'}})
      assert.deepEqual(rows.map(row=>row.objectKey),keys)
      throw rollback
    }),error=>error===rollback)
    assert.equal(await db.vehicle.count({where:{id}}),0)
    assert.equal(await db.vehicleMedia.count({where:{vehicleId:id}}),0)
    console.log('Gallery Turso six positions and rollback passed')
  } finally {await db.$disconnect()}
}
async function verify() {
  for (const [i,key] of keys.entries()) {
    const bytes=await sharp({create:{width:16,height:16,channels:3,background:{r:i*40,g:80,b:60}}}).webp({lossless:true}).toBuffer()
    if (action==='stage') await store.put(key,bytes)
    const response=await fetch(await store.url(key),{redirect:'error',signal:AbortSignal.timeout(10000)})
    assert.equal(response.status,200)
    assert.ok(bytes.equals(Buffer.from(await response.arrayBuffer())))
  }
  console.log('Gallery '+action+' six signed images passed')
}

try {
  if (action==='clean') await cleanup()
  else {
    if (action==='stage') await database()
    await verify()
  }
} catch {
  if (action==='stage') await cleanup()
  throw Error('Gallery '+action+' failed')
}
