import {createApp} from './app.js'
import {connect,settings} from './database.js'
import {r2} from './catalogue.js'
import {mailer} from './mail.js'
import {googleProvider} from './google.js'
import {z} from 'zod'

const origin = 'https://dennisautomobiles.vercel.app'
export function customerRoute(path,method) {
  if (path==='messages/unread') return ['GET','PATCH'].includes(method)
  if (path==='business' || path==='support/updates') return method==='GET'
  if (path==='support') return ['GET','POST'].includes(method)
  if (/^support\/[a-f0-9]{64}$/.test(path)) return method==='PATCH'
  if (/^orders\/[a-f0-9]{64}\/confirmation$/.test(path)) return method==='GET'
  if (path==='auth/security') return method==='GET'
  if (path==='auth/deletion-code' || path==='auth/delete-account' || path==='auth/password' || path==='auth/logout-others') return method==='POST'
  if (path==='listing-view') return method==='POST'
  if (path==='account/updates') return method==='GET' || method==='POST'
  if (method==='GET' && path==='account') return true
  if (method==='POST' && ['account/profile','account/favourites','account/recent'].includes(path)) return true
  if (method==='GET' && /^(auth\/session|catalogue(\/preview|\/(photo|front)\/[\w-]+)?)$/.test(path)) return true
  if (method==='POST' && /^auth\/(email|register|reset|login|logout|logout-all|google|google\/challenge)$/.test(path)) return true
  if (/^orders\/[a-f0-9]{64}\/messages$/.test(path)) return method==='GET'
  const match = /^(orders|reservations|enquiries|inspections|vehicle-requests)(\/[\w-]+)?$/.exec(path)
  return Boolean(match && (method==='GET' || (match[2] ? method==='PATCH' : method==='POST')))
}

export function customerApp(env) {
  if (env.VERCEL_PROJECT_ID!=='prj_93Ytwb9AMq7QA9IjwH2OI8tTyLBG' || env.VERCEL_ENV!=='production' ||
      !['live','accounts'].includes(env.VITE_INVENTORY) || env.LOCAL_AUTH_OUTBOX ||
      env.TURSO_DATABASE_URL!=='libsql://dennis-automobiles-owner-phoniexz.aws-us-east-2.turso.io')
    throw Error('Customer service disabled')
  const reservedEmail = z.email().parse(env.OWNER_EMAIL).toLowerCase()
  const store = r2(env)
  const deliver = mailer(env)
  const google = googleProvider(env.GOOGLE_CLIENT_ID)
  if (!store || !deliver || !google) throw Error('Incomplete configuration')
  const config = settings(env)
  const db = connect({...config,url:config.url.replace('libsql:','https:')})
  return createApp(db,undefined,{store,deliver,google,reservedEmail,customerHost:true,allowSamples:env.VITE_INVENTORY==='accounts'})
}

export function customerHandler(getApp) {
  return (req,res)=>{
    res.setHeader('Cache-Control','private, no-store')
    const url = new URL(req.url,origin)
    const path = url.pathname.startsWith('/api/v1/') ? url.pathname.slice(8) : url.searchParams.get('customerPath')
    if (!path || !customerRoute(path,req.method)) return res.writeHead(404).end()
    if (req.headers.authorization || (req.method!=='GET' &&
        (req.headers.origin!==origin || req.headers['x-catalogue']!=='browser' ||
        req.headers['content-type']?.split(';')[0]!=='application/json')))
      return res.writeHead(403).end()
    const query = new URLSearchParams()
    for (const key of ['status','page',...(path.endsWith('/messages')?['before']:[])]) for (const value of new Set(url.searchParams.getAll(key))) query.append(key,value)
    req.url = '/api/v1/'+path+(query.size?'?'+query:'')
    let app
    try { app = getApp() }
    catch {
      res.writeHead(503,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({error:'Customer accounts are not yet available.'}))
    }
    return app(req,res)
  }
}
