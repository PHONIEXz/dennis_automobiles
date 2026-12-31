import { catalogue } from './catalogue.js'
import { authentication } from './auth.js'
import { inspections } from './inspections.js'
import { sourcing } from './sourcing.js'
import { enquiries } from './enquiries.js'
import { inventory } from './inventory.js'
import express from 'express'

export function createApp(db, sessions, options = {}) {
  const app = express()
  app.disable('x-powered-by')
  app.use((req,res,next)=>{
    if ((req.get('X-Catalogue')==='browser' || (req.method==='GET' && req.path.startsWith('/api/v1/catalogue/photo/'))) && !req.get('Authorization')) {
      const token = /(?:^|; *)__Host-dennis=([0-9a-f]{64})(?:;|$)/.exec(req.get('Cookie') || '')?.[1]
      if (token) req.headers.authorization = 'Bearer '+token
    }
    next()
  })
  const auth = sessions ? null : authentication(db,options)
  sessions ??= auth.sessions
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
  app.use('/api/v1/enquiries', enquiries(db, sessions))
  app.use('/api/v1/vehicle-requests', sourcing(db, sessions))
  app.use('/api/v1/inspections', inspections(db, sessions))
  app.use((_req, res) => res.status(404).json({ error: 'Not found' }))
  app.use((error, _req, res, _next) => {
    const code = [400,413,415].includes(error.status) ? error.status : 500
    res.status(code).json({ error: code === 500 ? 'Internal error' : 'Invalid request' })
  })
  return app
}
