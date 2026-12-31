import {createRemoteJWKSet,jwtVerify} from 'jose'
import {z} from 'zod'

const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
const claims = z.object({
  sub:z.string().min(1).max(255),email:z.email().max(254),email_verified:z.literal(true),
  name:z.string().optional(),azp:z.string().optional(),nonce:z.string()
})

export function googleProvider(clientId,publicKeys=keys) {
  if (!clientId) return null
  z.string().regex(/^[\w-]+\.apps\.googleusercontent\.com$/).parse(clientId)
  return {clientId,async verify(credential,nonce) {
    const {payload} = await jwtVerify(credential,publicKeys,{
      algorithms:['RS256'],issuer:['https://accounts.google.com','accounts.google.com'],
      audience:clientId,requiredClaims:['exp','iat','sub'],maxTokenAge:'5m',clockTolerance:5
    })
    const data = claims.parse(payload)
    if (data.nonce!==nonce || (data.azp && data.azp!==clientId)) throw Error('Invalid Google identity')
    return {id:'google:'+data.sub,email:data.email.toLowerCase(),name:data.name?.trim().slice(0,100) || 'Customer'}
  }}
}
