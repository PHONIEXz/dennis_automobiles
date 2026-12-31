import { Secret } from 'otpauth'
import { hashPassword } from './auth.js'

if (!process.stdout.isTTY) throw new Error('Run in a private interactive terminal')
const chunks = []
for await (const chunk of process.stdin) chunks.push(chunk)
const password = Buffer.concat(chunks).toString().replace(/\r?\n$/,'')
if (password.length<15 || password.length>128 || /[\r\n]/.test(password))
  throw new Error('Supply a single password of 15–128 characters on stdin')
console.log('OWNER_PASSWORD_HASH='+await hashPassword(password))
console.log('OWNER_TOTP_SECRET='+new Secret({size:20}).base32)
