import { ownerSite } from './owner-site.js'
import { verifyOwnerService } from './activation.js'
import { r2 } from './catalogue.js'
import { ownerConfig } from './auth.js'
import { mailer } from './mail.js'
import { z } from 'zod'
import { createApp } from './app.js'
import { connect, settings } from './database.js'

const port = z.coerce.number().int().min(1).max(65535).parse(process.env.PORT || 4000)
const db = connect(settings(process.env))
const options = {store:r2(process.env),owner:ownerConfig(process.env),deliver:mailer(process.env)}
const ownerOnly = process.env.OWNER_SITE==='1'
if (ownerOnly || process.env.NODE_ENV==='production' || process.env.VERIFY_OWNER_SERVICE==='1') {
  await verifyOwnerService(db,options)
}
const api = createApp(db, undefined, {...options,ownerOnly})
const server = (ownerOnly ? await ownerSite(api) : api).listen(port, '127.0.0.1', () => {
  console.log('Backend listening on http://127.0.0.1:' + port)
})
for (const signal of ['SIGTERM','SIGINT']) {
  process.once(signal, () => server.close(() => db.$disconnect()))
}
