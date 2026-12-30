import { PrismaClient } from '@prisma/client'
import { PrismaLibSQL } from '@prisma/adapter-libsql'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

const schemaDir = fileURLToPath(new URL('../prisma/', import.meta.url))

export function settings(env) {
  if (env.TURSO_DATABASE_URL || env.TURSO_AUTH_TOKEN) {
    return {
      url: z.string().regex(/^libsql:\/\/[a-z0-9.-]+\.turso\.io$/i).parse(env.TURSO_DATABASE_URL),
      authToken: z.string().trim().min(1).parse(env.TURSO_AUTH_TOKEN)
    }
  }
  const local = z.string().regex(/^file:.+/).parse(env.DATABASE_URL)
  return { url: 'file:' + resolve(schemaDir, local.slice(5)) }
}

export function connect(config) {
  return new PrismaClient({ adapter: new PrismaLibSQL(config) })
}
