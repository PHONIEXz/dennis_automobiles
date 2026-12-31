import { live, loadInventory } from './inventory.js'

async function start() {
  if (import.meta.env.VITE_INVENTORY==='owner-preview') {
    const {preview} = await import('./owner-preview.js')
    if (!await preview()) return
  }
  if (live) await loadInventory()
  await import('./render.jsx')
}
start().catch(()=>{
  const root = document.getElementById('root')
  root.textContent = 'The catalogue is temporarily unavailable. '
  const retry = document.createElement('button')
  retry.textContent = 'Try again'
  retry.onclick = ()=>location.reload()
  root.append(retry)
})
