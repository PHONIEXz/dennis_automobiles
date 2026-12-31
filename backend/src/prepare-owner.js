import { production } from './production-db.js'

if (process.env.VERCEL_ENV==='production' && process.env.VERCEL_PROJECT_ID==='prj_uIpE7aAsNDM9oYNZcz5B9RDRIN57') {
  if (process.env.TURSO_AUTH_TOKEN) {
    console.log('Owner schema',await production(process.env))
  } else {
    console.warn('Database credentials pending. Owner API remains disabled.')
  }
}
