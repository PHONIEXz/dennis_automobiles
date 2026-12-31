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
    const unsigned = await read()
    if (![401,403,404].includes(unsigned.status)) {
      // R2 can reject a missing Authorization header as an S3 protocol error.
      const xml = unsigned.status===400 ? await unsigned.text() : ''
      const code = xml.match(/<Code>([A-Za-z]{1,40})<\/Code>/)?.[1]
      const denied = ['InvalidArgument','InvalidRequest','AuthorizationHeaderMalformed','AccessDenied'].includes(code)
        && /authorization|authentication|access denied|signature/i.test(xml)
      if (!denied) {
        stage('R2 unsigned response '+unsigned.status+' '+(code || 'unknown'))
        throw Error('Check private bucket access')
      }
    }
  } finally {
    try { await store.remove(key) } catch (error) { stage('R2 cleanup'); throw error }
  }
}
