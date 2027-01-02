// The private host can review and update requests, never submit as a buyer.
export function ownerRoute(path,method) {
  if (path==='/api/v1/messages/unread') return ['GET','PATCH'].includes(method)
  if (/^\/api\/v1\/auth\/owner\/(invite|claim|cancel)$/.test(path)) return method==="POST"
  if (path==='/api/v1/catalogue/owner/samples') return method==='PATCH'
  if (path==='/api/v1/auth/owner/session') return method==='GET'
  if (path==='/api/v1/business') return ['GET','PUT'].includes(method)
  if (path==='/api/v1/activity' || path==='/api/v1/support') return method==='GET'
  if (/^\/api\/v1\/support\/[a-f0-9]{64}$/.test(path)) return method==='PATCH'
  if (path==='/api/v1/overview') return method==='GET'
  if (method==='PATCH' && path==='/api/v1/account/eligibility') return true
  if (method==='GET' && path==='/api/v1/account/customers') return true
  if (/^\/api\/v1\/(auth\/(owner\/login|logout)|catalogue\/owner(\/[a-zA-Z0-9-]+)?)$/.test(path)) return true
  if (method==='GET' && /^\/api\/v1\/vehicle-requests\/[\w-]+\/candidates$/.test(path)) return true
  if (/^\/api\/v1\/orders\/[a-f0-9]{64}\/messages$/.test(path)) return method==='GET'
  const match = /^\/api\/v1\/(orders|reservations|enquiries|inspections|vehicle-requests)(\/[\w-]+)?$/.exec(path)
  return Boolean(match && (method==='GET' || (match[2] && method==='PATCH')))
}
