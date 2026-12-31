import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {createApp} from '../src/app.js'

test('owner queues read rewritten pagination even with a pre-parsed hosting query',async t=>{
  const calls = []
  const model = {async findMany(args){ calls.push(args); return [] }}
  const token = 'a'.repeat(64)
  const app = createApp({enquiry:model,inspection:model,vehicleRequest:model},
    [{role:'owner',token,expires:Date.now()+60000}],{ownerOnly:true})
  const server = createServer((req,res)=>{
    const url = new URL(req.url,'http://localhost')
    Object.defineProperty(req,'query',{value:Object.fromEntries(url.searchParams)})
    const route = '/api/v1/'+url.searchParams.get('ownerPath')
    url.searchParams.delete('ownerPath')
    req.url = route+url.search
    app(req,res)
  }).listen(0,'127.0.0.1')
  t.after(()=>server.close())
  await once(server,'listening')
  for (const [path,status] of [['enquiries','open'],['inspections','CONFIRMED'],['vehicle-requests','SOURCING']]) {
    const get = params=>fetch('http://127.0.0.1:'+server.address().port+'/api?path=internal&__route=queue&ownerPath='+path+'&'+params,
      {headers:{Authorization:'Bearer '+token}})
    for (const page of [1,2]) {
      const result = await get('page='+page+(page===2?'&status='+status:''))
      assert.equal(result.status,200,path)
      assert.equal((await result.json()).page,page)
      assert.equal(calls.at(-1).skip,(page-1)*20)
    }
    assert.equal((await get('page=2&page=2&status='+status)).status,200)
    assert.equal(calls.at(-1).skip,20)
    const direct = 'http://127.0.0.1:'+server.address().port+'/api?ownerPath='+path
    const before = calls.length
    assert.equal((await fetch(direct+'&page=1')).status,401)
    assert.equal((await fetch(direct+'&page=0')).status,400)
    assert.equal(calls.length,before)
    for (const bad of ['page=0','page=1&page=2','status=unknown'])
      assert.equal((await get(bad)).status,400)
  }
})
