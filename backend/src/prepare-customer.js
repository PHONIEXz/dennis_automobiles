import {production} from './production-db.js'
const env = process.env
if (env.VERCEL_ENV==='production' && env.VERCEL_PROJECT_ID==='prj_93Ytwb9AMq7QA9IjwH2OI8tTyLBG' &&
    ['accounts','live'].includes(env.VITE_INVENTORY)) {
  const status=await production(env)
  console.log('Customer schema',status)
  if (status==='upgraded') await import('./customer-readiness.js')
}
