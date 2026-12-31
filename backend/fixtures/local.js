import { readdir,readFile } from 'node:fs/promises'

export async function migrate(sql) {
  const root = new URL('../prisma/migrations/',import.meta.url)
  for (const dir of (await readdir(root)).filter(name=>/^\d+_/.test(name)).sort()) {
    await sql.executeMultiple(await readFile(new URL(dir+'/migration.sql',root),'utf8'))
  }
}

export function localSessions(env) {
  if (env.NODE_ENV==='production' || env.TURSO_DATABASE_URL || env.TURSO_AUTH_TOKEN) return []
  const tokens = [env.LOCAL_CUSTOMER_TOKEN,env.LOCAL_OWNER_TOKEN]
  if (!tokens.some(Boolean)) return []
  if (tokens[0]===tokens[1] || tokens.some(t=>!t || !/^[a-f0-9]{64}$/.test(t))) {
    throw new Error('Configure two distinct 32-byte hexadecimal local tokens')
  }
  return tokens.map((token,i)=>({token,customerId:i?undefined:'local-buyer',role:i?'owner':'customer',expires:Date.now()+3600000}))
}
