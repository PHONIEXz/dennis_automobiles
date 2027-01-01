import { readFile } from 'node:fs/promises'
import { createClient } from '@libsql/client'

const target = 'libsql://dennis-automobiles-owner-phoniexz.aws-us-east-2.turso.io'
export async function provision(client) {
  const reference = createClient({url:'file::memory:'})
  const schema = async db=>(await db.execute("SELECT type,name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name")).rows.map(r=>[r.type,r.name,r.sql])
  try {
    const scripts = await Promise.all(['0001_foundation','0002_auth','0003_catalogue','0004_accounts'].map(name=>
      readFile(new URL('../prisma/migrations/'+name+'/migration.sql',import.meta.url),'utf8')))
    const sql = scripts.join('\n')
    await reference.executeMultiple(scripts.slice(0,-1).join('\n'))
    const previous = await schema(reference)
    await reference.executeMultiple(scripts.at(-1))
    const expected = await schema(reference)
    const existing = await schema(client)
    if (!existing.length) await client.executeMultiple('BEGIN IMMEDIATE;\n'+sql+'\nCOMMIT;')
    const upgrade = JSON.stringify(existing)===JSON.stringify(previous)
    if (upgrade) await client.executeMultiple('BEGIN IMMEDIATE;\n'+scripts.at(-1)+'\nCOMMIT;')
    if (JSON.stringify(await schema(client))!==JSON.stringify(expected))
      throw Error('Unexpected database schema. Review manually before making changes.')
    if ((await client.execute('PRAGMA foreign_key_check')).rows.length) throw Error('Invalid references')
    return upgrade?'upgraded':existing.length?'verified':'initialised'
  } finally { reference.close() }
}

export async function production(env) {
  if (env.TURSO_DATABASE_URL!==target || !env.TURSO_AUTH_TOKEN?.trim())
    throw Error('Dedicated Turso production credentials required')
  const client = createClient({url:target.replace('libsql:','https:'),authToken:env.TURSO_AUTH_TOKEN})
  try { return await provision(client) } finally { client.close() }
}
