import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { r2 } from './catalogue.js'

const store = r2(process.env)
if (!store) throw Error('Configure private R2 storage first.')
const key = 'checks/'+randomUUID()+'.webp'
const photo = await sharp({create:{width:8,height:8,channels:3,background:'green'}}).webp().toBuffer()
await store.put(key,photo)
try {
  const url = new URL(await store.url(key))
  const read = async ()=>fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)})
  const result = await read()
  if (!result.ok || !photo.equals(Buffer.from(await result.arrayBuffer()))) throw Error('Photo read failed')
  url.search = ''
  if (![401,403,404].includes((await read()).status)) throw Error('Check private bucket access')
} finally {
  await store.remove(key)
}
console.log('Upload, signed download, unsigned endpoint denial and cleanup passed.')
