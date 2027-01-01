// Explicit deployment check, isolated by rollback. Never use a real customer.
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {settings,connect} from '../src/database.js'
import {verifyPurchase} from '../src/purchase-verification.js'
import {eligible} from '../src/sales.js'

assert.equal(process.env.VERCEL_PROJECT_ID,'prj_uIpE7aAsNDM9oYNZcz5B9RDRIN57')
const config=settings(process.env)
const db=connect({...config,url:config.url.replace('libsql:','https:')})
const id='google:'+randomUUID()
const rollback=new Error('rollback')
let stage='customer'
try {
  await db.$transaction(async tx=>{
    const email=randomUUID()+'@example.invalid'
    await tx.customer.create({data:{id,name:'Private check',email}})
    stage='verify'
    await verifyPurchase(tx,id,true)
    assert.ok(await eligible(tx,id))
    stage='undo'
    await verifyPurchase(tx,id,false)
    assert.equal(await eligible(tx,id),false)
    stage='reply'
    const enquiry=await tx.enquiry.create({data:{customerId:id,senderName:'Private check',contact:email,message:'Check'}})
    await tx.enquiryReply.create({data:{enquiryId:enquiry.id,author:'Dealership',body:'Reply'}})
    assert.equal(await tx.enquiryReply.count({where:{enquiryId:enquiry.id}}),1)
    throw rollback
  })
} catch (error) {
  if (error!==rollback) throw Error('Workflow check failed at '+stage)
  assert.equal(await db.customer.count({where:{id}}),0)
  assert.equal(await db.ownerActivity.count({where:{reference:id}}),0)
  console.log('Workflow check passed: purchase verification, undo, enquiry reply and rollback')
} finally {await db.$disconnect()}
