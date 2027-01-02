import {createCipheriv,createDecipheriv,randomBytes,createHash} from 'node:crypto'
import {verify} from '@node-rs/argon2'
import {TOTP} from 'otpauth'
import {z} from 'zod'
import {audit} from './activity.js'

// The original Vercel credentials remain the root key after handover.
const key=owner=>createHash('sha256').update('owner-transfer-v1:'+owner.version).digest()
const digest=value=>createHash('sha256').update(value).digest('hex')
const seal=(owner,email,credentials)=>{
  const iv=randomBytes(12)
  const cipher=createCipheriv('aes-256-gcm',key(owner),iv)
  cipher.setAAD(Buffer.from(email))
  const body=Buffer.concat([cipher.update(JSON.stringify(credentials)),cipher.final()])
  return Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64')
}
export async function activeOwner(db,owner) {
  if (!owner) return null
  const row=await db.ownerIdentity.findUnique({where:{id:1}})
  if (!row) return owner
  const bytes=Buffer.from(row.sealed,'base64')
  const cipher=createDecipheriv('aes-256-gcm',key(owner),bytes.subarray(0,12))
  cipher.setAuthTag(bytes.subarray(12,28))
  cipher.setAAD(Buffer.from(row.email))
  const {passwordHash,secret}=JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString())
  return {id:row.email,passwordHash,otp:new TOTP({secret}),factor:digest(secret),version:digest(row.sealed)}
}
const email=z.string().trim().toLowerCase().pipe(z.email().max(254))
const password=z.string().min(15).max(128)
const otp=z.string().regex(/^\d{6}$/)
const invalid=res=>res.status(400).json({error:'Check the handover code, email and authenticator code. Request a new handover if it expired.'})

export function claimRoute(api,db,owner,limit,hashPassword) {
  api.post('/owner/claim',limit,async(req,res)=>{
    const parsed=z.strictObject({email,password,otp,secret:z.string().regex(/^[A-Z2-7]{32}$/),code:z.string().regex(/^[a-f0-9]{64}$/)}).safeParse(req.body)
    if (!parsed.success) return invalid(res)
    const data=parsed.data
    const where={id:1,email:data.email,digest:digest(data.code),expiresAt:{gt:new Date()}}
    const invite=await db.ownerInvite.findFirst({where})
    if (!invite) return invalid(res)
    const factor=new TOTP({secret:data.secret})
    const timestamp=Date.now()
    if (factor.validate({token:data.otp,timestamp,window:0})!==0) return invalid(res)
    const sealed=seal(owner,data.email,{passwordHash:await hashPassword(data.password),secret:data.secret})
    const ok=await db.$transaction(async tx=>{
      const current=await activeOwner(tx,owner)
      if (!await tx.loginSession.findFirst({where:{digest:invite.session,ownerVersion:current.version,expiresAt:{gt:new Date()}}}) ||
          await tx.customer.findUnique({where:{email:data.email}})) return false
      const version=digest(data.secret)
      if (await tx.ownerStep.findUnique({where:{version}})) return false
      if (!(await tx.ownerInvite.deleteMany({where:{...where,expiresAt:{gt:new Date()}}})).count) return false
      await tx.ownerIdentity.upsert({where:{id:1},update:{email:data.email,sealed},create:{id:1,email:data.email,sealed}})
      await tx.ownerStep.create({data:{version,step:Math.floor(timestamp/30000)}})
      await tx.loginSession.deleteMany({where:{customerId:null}})
      await audit(tx,'Security','Transferred owner access')
      return true
    })
    if (!ok) return invalid(res)
    res.sendStatus(204)
  })
}
export function inviteRoutes(api,db,owner,limit) {
  api.post('/owner/cancel',async(req,res)=>{
    if (!res.locals.owner) return res.sendStatus(403)
    await db.ownerInvite.deleteMany({})
    res.sendStatus(204)
  })
  api.post('/owner/invite',limit,async(req,res)=>{
    if (!res.locals.owner) return res.sendStatus(403)
    const parsed=z.strictObject({email,password,otp}).safeParse(req.body)
    if (!parsed.success) return invalid(res)
    const data=parsed.data
    const current=await activeOwner(db,owner)
    if (!await verify(current.passwordHash,data.password)) return invalid(res)
    if (data.email===current.id || await db.customer.findUnique({where:{email:data.email}}))
      return res.status(409).json({error:'Use a different email without a customer account.'})
    const code=randomBytes(32).toString('hex')
    const session=res.locals.session.digest
    const expiresAt=new Date(Date.now()+900000)
    const saved=await db.$transaction(async tx=>{
      const timestamp=Date.now()
      if (current.otp.validate({token:data.otp,timestamp,window:0})!==0 ||
          !await tx.loginSession.findFirst({where:{digest:session,ownerVersion:current.version,expiresAt:{gt:new Date()}}})) return false
      const step=Math.floor(timestamp/30000)
      if (!(await tx.ownerStep.updateMany({where:{version:current.factor,step:{lt:step}},data:{step}})).count) return false
      await tx.ownerInvite.deleteMany({})
      await tx.ownerInvite.create({data:{id:1,email:data.email,digest:digest(code),session,expiresAt}})
      await audit(tx,'Security','Created owner handover code')
      return true
    })
    if (!saved) return res.status(400).json({error:'Use a fresh authenticator code.'})
    res.json({code,expiresAt})
  })
}
