import {unread} from './unread.js'
import {operations} from './operations.js'
import {overview,recordView} from './overview.js'
import {sales,expire} from './sales.js'
import {accounts} from './accounts.js'
import { catalogue } from './catalogue.js'
import { authentication } from './auth.js'
import { inspections } from './inspections.js'
import { sourcing } from './sourcing.js'
import { enquiries } from './enquiries.js'
import { rateLimit } from 'express-rate-limit'
import { inventory,requireSession } from './inventory.js'
import express from 'express'

export function createApp(db, sessions, options = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use((req,res,next)=>{
    if (options.ownerOnly && req.get('X-Owner-UI')==='browser') {
      if (req.get('Authorization') || (req.get('Sec-Fetch-Site') && req.get('Sec-Fetch-Site')!=='same-origin'))
        return res.status(403).json({error:'Owner origin required'})
      const raw=/(?:^|; *)__Host-dennis-owner=([a-f0-9]{64})(?:;|$)/.exec(req.get('Cookie') || '')?.[1]
      if (raw) req.headers.authorization='Bearer '+raw
    }
    if ((req.get('X-Catalogue')==='browser' || (req.method==='GET' && req.path.startsWith('/api/v1/catalogue/photo/'))) && !req.get('Authorization')) {
      const token = /(?:^|; *)__Host-dennis=([0-9a-f]{64})(?:;|$)/.exec(req.get('Cookie') || '')?.[1]
      if (token) req.headers.authorization = 'Bearer '+token
    }
    next()
  })
  const auth = sessions ? null : authentication(db,options)
  sessions ??= auth.sessions
  app.use(['/api/v1/catalogue','/api/v1/vehicles','/api/v1/public/vehicles','/api/v1/inspections','/api/v1/vehicle-requests'],async (req,res,next)=>{
    if (!/^\/(photo|front)\//.test(req.path) && db.saleRequest) await expire(db)
    next()
  })
  app.use('/api/v1/catalogue',catalogue(db,sessions,options.store))
  app.use(express.json({ limit: '32kb' }))
  if (auth) app.use('/api/v1/auth',auth.api)
  app.get('/health', (_req, res) => res.json({ status: 'ok' }))
  app.get('/ready', async (_req, res) => {
    try {
      await db.vehicle.findFirst({ select: { id: true } })
      res.json({ status: 'ready' })
    } catch {
      res.status(503).json({ status: 'unavailable' })
    }
  })
  app.use('/api/v1', inventory(db, sessions))
  app.get('/api/v1/overview',requireSession(sessions),overview(db))
  if (!options.ownerOnly) app.post('/api/v1/listing-view',requireSession(sessions),rateLimit({
    windowMs:60000,limit:60,keyGenerator:(_req,res)=>res.locals.session.customerId || 'owner'
  }),recordView(db))
  const access = [requireSession(sessions)]
  if (options.ownerOnly) access.push((_req,res,next)=>
    res.locals.owner ? next() : res.status(403).json({error:'Owner access required'}))
  else if (auth) access.push(rateLimit({
    windowMs:3600000,limit:30,skip:req=>req.method!=='POST' || req.path==='/recent',
    keyGenerator:(_req,res)=>res.locals.session.customerId || 'owner',
    message:{error:'Too many submissions. Please try again later.'}
  }))
  unread(app,db,access)
  operations(app,db,access,options.ownerOnly)
  for (const kind of ['orders','reservations']) app.use('/api/v1/'+kind,sales(db,access,options.ownerOnly,kind))
  app.use('/api/v1/account',accounts(db,access,options.allowSamples))
  app.use('/api/v1/enquiries', enquiries(db, access, options.ownerOnly))
  app.use('/api/v1/vehicle-requests', sourcing(db, access, options.ownerOnly))
  app.use('/api/v1/inspections', inspections(db, access, options.ownerOnly))
  app.use((_req, res) => res.status(404).json({ error: 'Not found' }))
  app.use((error, _req, res, _next) => {
    const code = [400,413,415].includes(error.status) ? error.status : 500
    res.status(code).json({ error: code === 500 ? 'Internal error' : 'Invalid request' })
  })
  return app
}
