import { createApp } from '../../backend/src/app.js'
import { ownerConfig } from '../../backend/src/auth.js'
import { r2 } from '../../backend/src/catalogue.js'
import { settings,connect } from '../../backend/src/database.js'
import { verifyOwnerService } from '../../backend/src/activation.js'

let ready
async function initialise(env) {
  if (!env.TURSO_DATABASE_URL || env.TURSO_DATABASE_URL.includes('dennis-automobiles-test-'))
    throw Error('Dedicated database required')
  const options = {owner:ownerConfig(env),store:r2(env)}
  const db = connect(settings(env))
  try {
    await verifyOwnerService(db,options)
    return createApp(db,undefined,options)
  } catch (error) {
    await db.$disconnect()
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
