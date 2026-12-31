import test from 'node:test'
import assert from 'node:assert/strict'
import { verifyOwnerService } from '../src/activation.js'
import { verifyStorage } from '../src/verify-storage.js'

test('missing owner or storage blocks startup before contacting database',async ()=>{
  for (const options of [{owner:{}},{store:{}}]) await assert.rejects(verifyOwnerService(null,options),/MFA/)
})

test('private storage probe checks content, rejects public reads and cleans up',async ()=>{
  for (const mode of ['private','public','corrupt']) {
    const files = new Map()
    const store = {
      put:(key,body)=>files.set(key,body),
      url:key=>'https://example.com/'+key+'?signature=test',
      remove:key=>files.delete(key)
    }
    const read = async url=>{
      if (!url.search && mode!=='public') return new Response(null,{status:403})
      return new Response(mode==='corrupt'?'invalid':files.get(url.pathname.slice(1)))
    }
    if (mode==='private') await verifyStorage(store,read)
    else await assert.rejects(verifyStorage(store,read),/Photo read failed|private bucket/)
    assert.equal(files.size,0)
  }
})
