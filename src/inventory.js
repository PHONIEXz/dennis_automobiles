const mode = import.meta.env?.VITE_INVENTORY
export const live = true
export const samples = mode!=='live'
export let hiddenSamples = []
export let business=null
export const whatsapp=()=>business?business.whatsapp.replace(/^0/,'234').replace(/^\+/,''):import.meta.env.VITE_DEALERSHIP_WHATSAPP?.replace(/[ +()-]/g,'')
export let items = []
export let profile = null
export async function request(path,data) {
  const response = await fetch('/api/v1/'+path,{method:data?'POST':'GET',
    headers:{'X-Catalogue':'browser','Content-Type':'application/json'},body:JSON.stringify(data)})
  if (response.status===401 && path==='auth/session') return null
  if (!response.ok) {
    const problem = await response.json()
    throw Object.assign(new Error(problem.error || 'Please try again.'),{code:problem.code})
  }
  return response.status===200 ? response.json() : null
}
export async function loadInventory() {
  profile = (await request('auth/session'))?.profile
  const path = profile?'catalogue':'catalogue/preview'
  const [catalogue,account,contact] = await Promise.all([request(path),profile ? request('account') : null,request('business').catch(()=>null)])
  business=contact
  items = catalogue.items
  hiddenSamples = catalogue.hiddenSamples || []
  if (account) Object.assign(profile,account.details,{recent:account.recent,saved:account.saved,returning:account.returning})
  const snapshot = JSON.stringify(catalogue)
  async function refresh() {
    if (document.hidden) return
    try {
      const next = (await request('auth/session'))?.profile
      if (next?.email!==profile?.email || JSON.stringify(await request(path))!==snapshot) location.reload()
    } catch { location.reload() }
  }
  window.addEventListener('focus',refresh)
  window.addEventListener('pageshow',event=>{if(event.persisted) refresh()})
  if (/^\/(home|catalogue|vehicles.*)?$/.test(location.pathname)) setInterval(refresh,60000)
}
