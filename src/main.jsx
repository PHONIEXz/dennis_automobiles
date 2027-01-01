import { loadInventory } from './inventory.js'

async function start() {
  await loadInventory()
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
