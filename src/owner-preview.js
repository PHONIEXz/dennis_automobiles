import './owner-preview.css'

export async function preview() {
  const exit = ()=>{
    sessionStorage.removeItem('dennis-demo-customer')
    document.body.replaceChildren()
    location.replace('/')
  }
  async function verify() {
    try {
      const response = await fetch('/api/v1/auth/demo',{cache:'no-store'})
      if (response.ok) {
        const remaining = Date.parse((await response.json()).expiresAt)-Date.now()
        if (remaining>0) return remaining
      }
    } catch { /* Leave the demo if the session cannot be verified. */ }
    exit()
  }
  const remaining = await verify()
  if (!remaining) return false
  setTimeout(exit,remaining)
  setInterval(verify,30000)
  window.addEventListener('focus',verify)
  window.addEventListener('pageshow',event=>{if(event.persisted) verify()})
  sessionStorage.setItem('dennis-demo-customer',JSON.stringify({name:'Tomi',email:'tomi@example.com',returning:true}))
  const banner = document.createElement('button')
  banner.className = 'preview-exit'
  banner.textContent = 'Customer demo · Sample data · Exit ×'
  banner.onclick = ()=>{sessionStorage.removeItem('dennis-demo-customer'); window.close(); exit()}
  document.body.append(banner)
  return true
}
