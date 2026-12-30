import express from 'express'

export function createApp(db) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '32kb' }))
  app.get('/health', (_req, res) => res.json({ status: 'ok' }))
  app.get('/ready', async (_req, res) => {
    try {
      await db.vehicle.findFirst({ select: { id: true } })
      res.json({ status: 'ready' })
    } catch {
      res.status(503).json({ status: 'unavailable' })
    }
  })
  app.use((_req, res) => res.status(404).json({ error: 'Not found' }))
  app.use((error, _req, res, _next) => {
    const code = [400,413,415].includes(error.status) ? error.status : 500
    res.status(code).json({ error: code === 500 ? 'Internal error' : 'Invalid request' })
  })
  return app
}
