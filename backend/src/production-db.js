import { readFile } from 'node:fs/promises'
import { createClient } from '@libsql/client'

const target = 'libsql://dennis-automobiles-owner-phoniexz.aws-us-east-2.turso.io'
export async function provision(client) {
  const reference = createClient({url:'file::memory:'})
  const schema = async db=>(await db.execute("SELECT type,name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name")).rows.map(r=>[r.type,r.name,r.sql])
  try {
    const scripts = await Promise.all(['0001_foundation','0002_auth','0003_catalogue','0004_accounts','0005_sales','0006_fulfilment','0007_views','0008_operations','0009_recent','0010_receipts','0011_replies','0012_samples','0013_handover','0014_delivery','0015_reference_photos','0016_order_messages','0017_message_reads'].map(name=>
      readFile(new URL('../prisma/migrations/'+name+'/migration.sql',import.meta.url),'utf8')))
    const existing = await schema(client)
    let start = existing.length ? -1 : 0
    for (const [i,script] of scripts.entries()) {
      await reference.executeMultiple(script)
      if (i>=2 && JSON.stringify(existing)===JSON.stringify(await schema(reference))) start=i+1
    }
    if (start<0) throw Error('Unexpected database schema. Review manually before making changes.')
    const expected = await schema(reference)
    const upgrade = start<scripts.length
    if (upgrade) await client.executeMultiple('BEGIN IMMEDIATE;\n'+scripts.slice(start).join('\n')+'\nCOMMIT;')
    if (JSON.stringify(await schema(client))!==JSON.stringify(expected))
      throw Error('Unexpected database schema. Review manually before making changes.')
    if ((await client.execute('PRAGMA foreign_key_check')).rows.length) throw Error('Invalid references')
    return !existing.length?'initialised':upgrade?'upgraded':'verified'
  } finally { reference.close() }
}

export async function production(env) {
  if (env.TURSO_DATABASE_URL!==target || !env.TURSO_AUTH_TOKEN?.trim())
    throw Error('Dedicated Turso production credentials required')
  const client = createClient({url:target.replace('libsql:','https:'),authToken:env.TURSO_AUTH_TOKEN})
  try { return await provision(client) } finally { client.close() }
}
