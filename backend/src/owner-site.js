import { ownerRoute } from './owner-routes.js'
import express from 'express'
import { fileURLToPath } from 'node:url'
import { access } from 'node:fs/promises'

export async function ownerSite(api,root=fileURLToPath(new URL('../../owner-live-dist/',import.meta.url))) {
  await access(root+'/index.html')
  const site = express()
  site.disable('x-powered-by')
  site.use((req,res,next)=>{
    res.set({
      'Cache-Control':'private, no-store',
      'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: https://*.r2.cloudflarestorage.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex'
    })
    if (ownerRoute(req.path,req.method))
      return api(req,res,next)
    next()
  })
  site.get(['/home','/customer','/orders','/compare','/catalogue','/request-vehicle','/vehicles/:id'],
    (req,res)=>res.sendFile('customer-demo.html',{root}))
  site.use(express.static(root,{cacheControl:false,redirect:false}))
  return site
}
