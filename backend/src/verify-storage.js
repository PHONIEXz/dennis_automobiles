import { randomUUID } from 'node:crypto'
import sharp from 'sharp'

export async function verifyStorage(store,fetchObject=fetch,stage=()=>{}) {
  const key = 'checks/'+randomUUID()+'.webp'
  const photo = await sharp({create:{width:8,height:8,channels:3,background:'green'}}).webp().toBuffer()
  stage('R2 upload')
  await store.put(key,photo)
  try {
    stage('R2 signed read')
    const url = new URL(await store.url(key))
    const read = async ()=>fetchObject(url,{redirect:'error',signal:AbortSignal.timeout(15000)})
    const result = await read()
    if (!result.ok || !photo.equals(Buffer.from(await result.arrayBuffer()))) throw Error('Photo read failed')
    stage('R2 unsigned read')
    url.search = ''
    if (![401,403,404].includes((await read()).status)) throw Error('Check private bucket access')
  } finally {
    try { await store.remove(key) } catch (error) { stage('R2 cleanup'); throw error }
  }
}
