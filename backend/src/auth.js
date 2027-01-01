import {deletion} from './delete-account.js'
import {audit} from './activity.js'
import { createHash, randomBytes } from 'node:crypto'
import { Router } from 'express'
import { rateLimit,ipKeyGenerator } from 'express-rate-limit'
import { hash, verify } from '@node-rs/argon2'
import { TOTP } from 'otpauth'
import { z } from 'zod'
import { requireSession } from './inventory.js'

const email = z.string().trim().toLowerCase().pipe(z.email().max(254))
const password = z.string().min(15).max(128)
const code = z.string().regex(/^[a-f0-9]{64}$/)
const name = z.string().trim().min(1).max(100)
const token = ()=>randomBytes(32).toString('hex')
const digest = value=>createHash('sha256').update(value).digest('hex')
export const hashPassword = value=>hash(value,{memoryCost:19456,timeCost:2,parallelism:1})
const dummy = hashPassword(token())
const minute = 60000
const denied = res=>res.status(401).json({error:'Invalid credentials'})
const invalid = res=>res.status(400).json({error:'Invalid or expired request'})

export function ownerConfig(env) {
  const {OWNER_EMAIL,OWNER_PASSWORD_HASH,OWNER_TOTP_SECRET} = env
  if (![OWNER_EMAIL,OWNER_PASSWORD_HASH,OWNER_TOTP_SECRET].some(Boolean)) return null
  const id = email.parse(OWNER_EMAIL)
  if (!OWNER_PASSWORD_HASH?.startsWith('$argon2id$') || !/^[A-Z2-7]{32}$/.test(OWNER_TOTP_SECRET || ''))
    throw new Error('Invalid owner configuration')
  return {id,passwordHash:OWNER_PASSWORD_HASH,otp:new TOTP({secret:OWNER_TOTP_SECRET}),
    version:digest(JSON.stringify([id,OWNER_PASSWORD_HASH,OWNER_TOTP_SECRET])),
    factor:digest(OWNER_TOTP_SECRET)}
}

export function authentication(db,{owner,ownerOnly,deliver,google,customerHost,reservedEmail=owner?.id}) {
  const api = Router()
  const ownerCookie='__Host-dennis-owner'
  const idle=12*60*minute
  const browser=req=>ownerOnly && req.get('X-Owner-UI')==='browser'
  const sessions = async raw=>{
    const row = await db.loginSession.findUnique({where:{digest:digest(raw)}})
    if (!row || row.expiresAt<=new Date()) return
    if (row.customerId && !row.ownerVersion) return {role:'customer',customerId:row.customerId,digest:row.digest}
    if (!row.customerId && owner && row.ownerVersion===owner.version) return {role:'owner',digest:row.digest,expiresAt:row.expiresAt}
  }
  api.use((_req,res,next)=>{res.set('Cache-Control','private, no-store'); next()})
  const throttle = limit=>rateLimit({windowMs:15*minute,limit,standardHeaders:'draft-7',legacyHeaders:false,
    ...(customerHost ? {keyGenerator:req=>ipKeyGenerator(req.get('x-real-ip') || req.ip)} : {}),
    message:{error:'Try again later'}})
  const nonceCookie = '__Host-dennis-google'
  const nonceFlags = {httpOnly:true,secure:true,sameSite:'strict',path:'/'}
  api.post('/google/challenge',throttle(30),async (req,res)=>{
    if (!google || req.get('X-Catalogue')!=='browser') return res.sendStatus(404)
    const raw = token()
    res.cookie(nonceCookie,raw,{...nonceFlags,maxAge:5*minute})
    res.json({clientId:google.clientId,nonce:digest(raw)})
  })
  api.post('/google',throttle(10),async (req,res)=>{
    const raw = /(?:^|; *)__Host-dennis-google=([a-f0-9]{64})(?:;|$)/.exec(req.get('Cookie') || '')?.[1]
    if (!google || !raw || req.get('X-Catalogue')!=='browser') return denied(res)
    let identity
    try { identity = await google.verify(req.body.credential,digest(raw)) }
    catch { return denied(res) }
    // Only disclose the restriction after verifying the signed identity and nonce.
    if (identity.email===reservedEmail) return res.status(403).json({
      code:'OWNER_ACCOUNT',error:'This Google account is reserved for the owner dashboard. Choose another Google account to continue as a customer.'
    })
    const session = token()
    const expiresAt = new Date(Date.now()+480*minute)
    const issued = await db.$transaction(async tx=>{
      // Bind to the verified Google subject. Never merge by email alone.
      const existing = await tx.customer.findUnique({where:{id:identity.id}})
      if (existing && existing.email!==identity.email) return false
      if (!existing && await tx.customer.findUnique({where:{email:identity.email}})) return false
      const key = digest('google:'+raw)
      if (await tx.emailCode.findUnique({where:{digest:key}})) return false
      await tx.emailCode.deleteMany({where:{expiresAt:{lte:new Date()}}})
      await tx.emailCode.create({data:{digest:key,email:'',purpose:'google-used',expiresAt:new Date(Date.now()+10*minute)}})
      if (!existing) await tx.customer.create({data:identity})
      await tx.loginSession.deleteMany({where:{expiresAt:{lte:new Date()}}})
      await tx.loginSession.create({data:{customerId:identity.id,digest:digest(session),expiresAt}})
      return true
    })
    if (!issued) return denied(res)
    res.clearCookie(nonceCookie,nonceFlags)
    res.cookie('__Host-dennis',session,{httpOnly:true,secure:true,sameSite:'lax',path:'/',expires:expiresAt})
    res.json({expiresAt})
  })
  api.post('/email',throttle(5),async (req,res)=>{
    const parsed = z.strictObject({email,purpose:z.enum(['register','reset'])}).safeParse(req.body)
    if (!parsed.success) return invalid(res)
    if (!deliver) return res.status(503).json({error:'Email unavailable'})
    const data = parsed.data
    const existing = await db.customer.findUnique({where:{email:data.email}})
    await db.emailCode.deleteMany({where:{expiresAt:{lte:new Date()}}})
    if (data.email===reservedEmail || (data.purpose==='register' ? existing : !existing?.passwordHash)) return res.sendStatus(202)
    const raw = token()
    try {
      await db.emailCode.create({data:{...data,digest:digest(raw),expiresAt:new Date(Date.now()+15*minute)}})
      await deliver({...data,code:raw})
    } catch {
      await db.emailCode.deleteMany({where:{digest:digest(raw)}}).catch(()=>{})
      console.error('Account email delivery failed')
      return res.status(503).json({error:'Email delivery unavailable. Try again later.'})
    }
    res.sendStatus(202)
  })
  const finish = throttle(10)
  for (const purpose of ['register','reset']) {
    const schema = z.strictObject({code,password,...(purpose==='register' ? {name} : {})})
    api.post('/'+purpose,finish,async (req,res)=>{
      const input = schema.safeParse(req.body)
      if (!input.success) return invalid(res)
      const key = digest(input.data.code)
      const challenge = await db.emailCode.findUnique({where:{digest:key}})
      if (!challenge || challenge.purpose!==purpose || challenge.email===reservedEmail) return invalid(res)
      const passwordHash = await hashPassword(input.data.password)
      const email = challenge.email
      const ok = await db.$transaction(async tx=>{
        const used = await tx.emailCode.deleteMany({where:{digest:key,expiresAt:{gt:new Date()}}})
        if (!used.count) return false
        await tx.emailCode.deleteMany({where:{email}})
        if (purpose==='register') {
          await tx.customer.create({data:{email,name:input.data.name,passwordHash}})
        } else {
          const account = await tx.customer.update({where:{email,passwordHash:{not:null}},data:{passwordHash}})
          await tx.loginSession.deleteMany({where:{customerId:account.id}})
        }
        return true
      })
      if (!ok) return invalid(res)
      res.sendStatus(204)
    })
  }

  const login = throttle(10)
  for (const isOwner of [false,true]) {
    const schema = z.strictObject({email,password,...(isOwner ? {otp:z.string().regex(/^\d{6}$/)} : {})})
    api.post(isOwner ? '/owner/login' : '/login',login,async (req,res)=>{
      const parsed = schema.safeParse(req.body)
      if (!parsed.success) return denied(res)
      const data = parsed.data
      const account = isOwner ? owner : await db.customer.findUnique({where:{email:data.email}})
      const valid = await verify(account?.passwordHash ?? await dummy,data.password)
      if (!valid || !account?.passwordHash || (isOwner ? data.email!==owner.id : data.email===reservedEmail))
        return denied(res)
      const raw = token()
      const expiresAt = new Date(Date.now()+(isOwner && browser(req)?idle:(isOwner ? 15 : 480)*minute))
      const issued = await db.$transaction(async tx=>{
        await tx.loginSession.deleteMany({where:{expiresAt:{lte:new Date()}}})
        if (isOwner) {
          const timestamp = Date.now()
          if (owner.otp.validate({token:data.otp,timestamp,window:0})!==0) return false
          const step = Math.floor(timestamp/30000)
          const version = owner.factor
          await tx.ownerStep.upsert({where:{version},create:{version,step:0},update:{}})
          const taken = await tx.ownerStep.updateMany({where:{version,step:{lt:step}},data:{step}})
          if (!taken.count) return false
          await audit(tx,'Security','Signed in with MFA')
        } else if (!await tx.customer.findFirst({where:{id:account.id,passwordHash:account.passwordHash}})) return false
        await tx.loginSession.create({data:{digest:digest(raw),expiresAt,
          ...(isOwner ? {ownerVersion:owner.version} : {customerId:account.id})}})
        return true
      })
      if (!issued) return denied(res)
      if (isOwner && browser(req)) {
        res.cookie(ownerCookie,raw,flags)
        return res.json({expiresAt})
      }
      if (!isOwner && req.get('X-Catalogue')==='browser') {
        res.cookie('__Host-dennis',raw,{httpOnly:true,secure:true,sameSite:'lax',path:'/',expires:expiresAt})
        return res.json({expiresAt})
      }
      res.json({token:raw,expiresAt})
    })
  }
  // Preview receives only a session lookup digest. It cannot authenticate as a bearer.
  const previewCookie = '__Host-dennis-demo'
  const flags = {httpOnly:true,secure:true,sameSite:'strict',path:'/'}
  api.get('/demo',async (req,res)=>{
    const key = /(?:^|; *)__Host-dennis-demo=([a-f0-9]{64})(?:;|$)/.exec(req.get('Cookie') || '')?.[1]
    if (!key || !owner) return denied(res)
    const row = await db.loginSession.findUnique({where:{digest:key}})
    if (!row || row.customerId || row.ownerVersion!==owner.version || row.expiresAt<=new Date()) return denied(res)
    res.json({expiresAt:row.expiresAt})
  })
  api.use(requireSession(sessions))
  if (!ownerOnly) deletion(api,db,deliver,throttle)
  api.get('/owner/session',async (req,res)=>{
    const {role,digest}=res.locals.session
    if (!browser(req) || role!=='owner') return denied(res)
    if (req.get('X-Owner-Check')==='passive') {
      const {expiresAt}=res.locals.session
      return res.json({role,expiresAt,remainingMs:Math.max(0,+expiresAt-Date.now())})
    }
    const expiresAt=new Date(Date.now()+idle)
    const renewed=await db.loginSession.updateMany({where:{digest,ownerVersion:owner.version,expiresAt:{gt:new Date()}},data:{expiresAt}})
    if (!renewed.count) return denied(res)
    res.json({role,expiresAt,remainingMs:idle})
  })
  api.post('/demo',(req,res)=>{
    const session = res.locals.session
    if (session.role!=='owner') return res.sendStatus(403)
    res.cookie(previewCookie,session.digest,{...flags,maxAge:15*minute})
    res.sendStatus(204)
  })
  api.get('/session',async (_req,res)=>{
    const {role,customerId} = res.locals.session
    const profile = customerId ? await db.customer.findUnique({where:{id:customerId},select:{email:true,name:true}}) : null
    res.json({role,customerId,profile})
  })
  api.post('/logout',async (_req,res)=>{
    if (res.locals.session.role==='owner') {
      res.clearCookie(ownerCookie,flags)
      res.clearCookie(previewCookie,flags)
    }
    res.clearCookie('__Host-dennis',{httpOnly:true,secure:true,sameSite:'lax',path:'/'})
    await db.$transaction(async tx=>{
      await tx.loginSession.deleteMany({where:{digest:res.locals.session.digest}})
      if (res.locals.session.role==='owner') await audit(tx,'Security','Signed out')
    })
    res.sendStatus(204)
  })
  api.get('/security',async (_req,res)=>{
    const {customerId,role,digest}=res.locals.session
    if (role!=='customer' || !customerId) return denied(res)
    const current=await db.loginSession.findUnique({where:{digest},select:{expiresAt:true,customer:{select:{email:true}}}})
    if (!current) return denied(res)
    const others=await db.loginSession.count({where:{customerId,digest:{not:digest},expiresAt:{gt:new Date()}}})
    res.json({email:current.customer.email,google:customerId.startsWith('google:'),expiresAt:current.expiresAt,others})
  })
  api.post('/password',throttle(5),async (req,res)=>{
    const {role,customerId,digest:session}=res.locals.session
    if (role!=='customer' || !customerId || customerId.startsWith('google:')) return res.status(403).json({error:'Use Google to manage your password.'})
    const parsed=z.strictObject({current:password,password}).safeParse(req.body)
    if (!parsed.success || parsed.data.current===parsed.data.password)
      return res.status(400).json({error:'Choose a different password of 15–128 characters.'})
    const user=await db.customer.findUnique({where:{id:customerId}})
    if (!user?.passwordHash || !await verify(user.passwordHash,parsed.data.current))
      return res.status(403).json({error:'Current password is incorrect.'})
    const passwordHash=await hashPassword(parsed.data.password)
    const changed=await db.$transaction(async tx=>{
      if (!await tx.loginSession.findFirst({where:{digest:session,customerId,expiresAt:{gt:new Date()}}})) return false
      const result=await tx.customer.updateMany({where:{id:customerId,passwordHash:user.passwordHash},data:{passwordHash}})
      if (!result.count) return false
      await tx.emailCode.deleteMany({where:{email:user.email}})
      await tx.loginSession.deleteMany({where:{customerId}})
      return true
    })
    if (!changed) return denied(res)
    res.clearCookie('__Host-dennis',{httpOnly:true,secure:true,sameSite:'lax',path:'/'})
    res.sendStatus(204)
  })
  api.post('/logout-others',async (_req,res)=>{
    const {customerId,role,digest}=res.locals.session
    if (role!=='customer'||!customerId) return denied(res)
    await db.loginSession.deleteMany({where:{customerId,digest:{not:digest}}})
    res.sendStatus(204)
  })
  api.post('/logout-all',async (_req,res)=>{
    const {customerId} = res.locals.session
    await db.loginSession.deleteMany({where:{customerId:customerId ?? null}})
    res.clearCookie('__Host-dennis',{httpOnly:true,secure:true,sameSite:'lax',path:'/'})
    res.sendStatus(204)
  })
  return {api,sessions}
}
