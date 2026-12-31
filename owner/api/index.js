import { createApp } from '../../backend/src/app.js'
import { ownerConfig } from '../../backend/src/auth.js'
import { r2 } from '../../backend/src/catalogue.js'
import { settings,connect } from '../../backend/src/database.js'
import { verifyOwnerService } from '../../backend/src/activation.js'

let ready
async function initialise(env) {
  if (!env.TURSO_DATABASE_URL || env.TURSO_DATABASE_URL.includes('dennis-automobiles-test-'))
    throw Error('Dedicated database required')
  let stage = 'owner credentials'
  let db
  try {
    const owner = ownerConfig(env)
    stage = 'R2 credentials'
    const store = r2(env)
    stage = 'database client'
    const config = settings(env)
    db = connect({...config,url:config.url.replace('libsql:', 'https:')})
    const options = {owner,store}
    stage = 'database queries'
    await verifyOwnerService(db,options,step=>{stage=step})
    stage = 'Express setup'
    return createApp(db,undefined,options)
  } catch (error) {
    const code = String(error?.code || error?.name)
    const safe = /^(P[0-9]{4}|SQLITE_[A-Z_]+|AccessDenied|SignatureDoesNotMatch|InvalidAccessKeyId|NoSuchBucket|ZodError|PrismaClientInitializationError|PrismaClientUnknownRequestError|ENOTFOUND|ETIMEDOUT)$/
    console.error('Owner startup failed',stage,safe.test(code)?code:'error',Number(error?.$metadata?.httpStatusCode)||'')
    await db?.$disconnect()
    throw error
  }
}

export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store')
  const url = new URL(req.url,'https://localhost')
  const route = ['/api','/api/index'].includes(url.pathname)
    ? '/api/v1/'+url.searchParams.get('ownerPath') : url.pathname
  if (!/^\/api\/v1\/(auth\/(owner\/login|logout)|catalogue\/owner(\/[a-zA-Z0-9-]+)?)$/.test(route)) {
    res.statusCode = 404
    return res.end()
  }
  req.url = route
  try {
    ready ??= initialise(process.env)
    const app = await ready
    return app(req,res)
  } catch {
    ready = undefined
    res.statusCode = 503
    res.setHeader('Content-Type','application/json')
    res.end(JSON.stringify({error:'Owner service is not configured.'}))
  }
}
