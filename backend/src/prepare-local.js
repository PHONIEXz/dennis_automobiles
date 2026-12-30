import { open } from 'node:fs/promises'
import { settings } from './database.js'

// Prisma CLI resolves relative SQLite paths from the schema directory.
const { url } = settings({ DATABASE_URL: process.env.DATABASE_URL })
const file = await open(url.slice(5), 'a', 0o600)
await file.close()
