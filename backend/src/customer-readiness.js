// Read-only production checks. Never print credentials, customer data or signed URLs.
import {settings,connect} from './database.js'
import {r2} from './catalogue.js'
import {googleProvider} from './google.js'
import {ListObjectsV2Command,S3Client} from '@aws-sdk/client-s3'
import nodemailer from 'nodemailer'

const env = process.env
async function check(label,task) {
  try {
    const detail = await task()
    console.log('Customer check',label,'PASS',detail || '')
  } catch (error) {
    const code = ['EAUTH','ETIMEDOUT','ESOCKET','ECONNECTION','AccessDenied','NoSuchBucket','InvalidAccessKeyId','SignatureDoesNotMatch'].find(x=>x===error.code || x===error.name)
    console.log('Customer check',label,'FAIL',code || Number(error.$metadata?.httpStatusCode) || 'configuration or connection')
    process.exitCode = 1
  }
}

async function database() {
  if (env.TURSO_DATABASE_URL!=='libsql://dennis-automobiles-owner-phoniexz.aws-us-east-2.turso.io') throw Error()
  const config = settings(env)
  const db = connect({...config,url:config.url.replace('libsql:','https:')})
  try {
    await Promise.all(['customer','loginSession','emailCode','enquiry','inspection','vehicleRequest','receipt'].map(name=>db[name].count()))
    const listings = await db.vehicle.findMany({where:{collections:{not:null},status:'AVAILABLE'},
      select:{media:{select:{position:true}}}})
    const complete = listings.filter(v=>[0,1,2,3,4,5].every(i=>v.media.some(m=>m.position===i)))
    return 'available='+listings.length+' six-view='+complete.length
  } finally { await db.$disconnect() }
}

async function storage() {
  const store = r2(env)
  const client = new S3Client({region:'auto',endpoint:'https://'+env.R2_ACCOUNT_ID+'.r2.cloudflarestorage.com',
    forcePathStyle:true,credentials:{accessKeyId:env.R2_ACCESS_KEY_ID,secretAccessKey:env.R2_SECRET_ACCESS_KEY}})
  try {
    const page = await client.send(new ListObjectsV2Command({Bucket:env.R2_BUCKET,MaxKeys:1}),{abortSignal:AbortSignal.timeout(15000)})
    const key = page.Contents?.[0]?.Key
    if (!key) return 'empty bucket, list only'
    const url = new URL(await store.url(key))
    const read = async ()=>{
      const response = await fetch(url,{headers:{Range:'bytes=0-0'},redirect:'error',signal:AbortSignal.timeout(15000)})
      await response.body?.cancel()
      return response.status
    }
    if (![200,206].includes(await read())) throw Error()
    url.search = ''
    if (![401,403,404].includes(await read())) throw Error()
    return 'signed read and anonymous denial'
  } finally { client.destroy() }
}

async function smtp() {
  if (env.SMTP_HOST!=='smtp.gmail.com' || !env.SMTP_USER || env.SMTP_FROM!==env.SMTP_USER || !env.SMTP_PASSWORD) throw Error()
  const transport = nodemailer.createTransport({host:env.SMTP_HOST,port:465,secure:true,
    connectionTimeout:12000,greetingTimeout:12000,socketTimeout:15000,
    auth:{user:env.SMTP_USER,pass:env.SMTP_PASSWORD}})
  try { await transport.verify() } finally { transport.close() }
}

async function google() {
  if (!googleProvider(env.GOOGLE_CLIENT_ID)) throw Error()
  const response = await fetch('https://www.googleapis.com/oauth2/v3/certs',{signal:AbortSignal.timeout(10000)})
  if (!response.ok || !(await response.json()).keys?.length) throw Error()
  return 'client format and public keys only'
}

if (env.VERCEL_ENV==='production' && env.VERCEL_PROJECT_ID==='prj_93Ytwb9AMq7QA9IjwH2OI8tTyLBG') {
  await Promise.all([check('Turso',database),check('R2',storage),check('SMTP',smtp),check('Google',google)])
}
