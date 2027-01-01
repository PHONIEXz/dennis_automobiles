import nodemailer from 'nodemailer'
import { mkdir, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'

export function mailer(env) {
  if (env.LOCAL_AUTH_OUTBOX==='1') {
    if (env.NODE_ENV!=='development' || env.TURSO_DATABASE_URL || !env.DATABASE_URL?.startsWith('file:'))
      throw new Error('Local outbox requires a development file database')
    const dir = join(homedir(),'.dennis-auth')
    return async message=>{
      await mkdir(dir,{recursive:true,mode:0o700})
      await writeFile(join(dir,randomUUID()+'.json'),JSON.stringify(message),{mode:0o600,flag:'wx'})
    }
  }
  if (!env.SMTP_HOST) return null
  const from = z.email().parse(env.SMTP_FROM)
  const smtp = nodemailer.createTransport({host:env.SMTP_HOST,port:465,secure:true,
    auth:{user:z.string().min(1).parse(env.SMTP_USER),pass:z.string().min(1).parse(env.SMTP_PASSWORD)}})
  return ({email,code,purpose})=>smtp.sendMail({from,to:email,
    subject:purpose==='delete' ? 'Confirm deletion of your Dennis Automobiles account' : purpose==='register' ? 'Verify your Dennis Automobiles email' : 'Reset your Dennis Automobiles password',
    text:(purpose==='delete'?'This code permanently deletes your account when confirmed. Do not give it to anyone. ':'')+'Your single-use code expires in 15 minutes. Never share it.\n\n'+code+'\n\nIgnore this if you did not request it.'})
}
