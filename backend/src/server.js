import { localSessions } from './inventory.js'
import { z } from 'zod'
import { createApp } from './app.js'
import { connect, settings } from './database.js'

const port = z.coerce.number().int().min(1).max(65535).parse(process.env.PORT || 4000)
const db = connect(settings(process.env))
const server = createApp(db, localSessions(process.env)).listen(port, '127.0.0.1', () => {
  console.log('Backend listening on http://127.0.0.1:' + port)
})
for (const signal of ['SIGTERM','SIGINT']) {
  process.once(signal, () => server.close(() => db.$disconnect()))
}
