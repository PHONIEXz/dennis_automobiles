import {useEffect,useState} from 'react'

// The session secret stays in a host-only HttpOnly cookie.
export async function ownerRequest(route,method='GET',data,version,passive=false) {
  const headers={'Content-Type':'application/json','X-Owner-UI':'browser'}
  if (passive) headers['X-Owner-Check']='passive'
  if (version) headers['If-Match']=version
  const response=await fetch('/api/v1/'+route,{method,headers,body:JSON.stringify(data),cache:'no-store',credentials:'same-origin'})
  if (response.status===204) return
  const result=await response.json().catch(()=>({}))
  if (!response.ok) throw Object.assign(Error(result.error || 'Please retry.'),{status:response.status})
  return result
}

export function useOwnerSession() {
  const [state,setState]=useState('checking')
  useEffect(()=>{
    if (state==='offline') return
    let active=true
    let lastCheck=0
    let timer
    let sequence=0
    async function check(passive=false) {
      const attempt=++sequence
      lastCheck=Date.now()
      try {
        const result=await ownerRequest('auth/owner/session','GET',undefined,undefined,passive)
        if (!active || attempt!==sequence) return
        if (result.role!=='owner') return setState('signed-out')
        setState('signed-in')
        clearTimeout(timer)
        timer=setTimeout(()=>check(true),result.remainingMs+1000)
      } catch(e) {
        if (active && attempt===sequence) setState(e.status===401 || e.status===403?'signed-out':'offline')
      }
    }
    const focus=()=>{if (!document.hidden && Date.now()-lastCheck>1000) check()}
    const interaction=()=>{if (Date.now()-lastCheck>10*60000) check()}
    const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('owner-session'):null
    if (channel) channel.onmessage=()=>check()
    window.addEventListener('focus',focus)
    window.addEventListener('pageshow',focus)
    document.addEventListener('visibilitychange',focus)
    window.addEventListener('pointerdown',interaction)
    window.addEventListener('keydown',interaction)
    if (state!=='signed-out') check(state==='signed-in')
    return ()=>{
      active=false
      clearTimeout(timer)
      channel?.close()
      window.removeEventListener('focus',focus)
      window.removeEventListener('pageshow',focus)
      document.removeEventListener('visibilitychange',focus)
      window.removeEventListener('pointerdown',interaction)
      window.removeEventListener('keydown',interaction)
    }
  },[state])
  function changed(signedIn) {
    setState(signedIn?'signed-in':'signed-out')
    if (typeof BroadcastChannel==='function') {
      const channel=new BroadcastChannel('owner-session')
      channel.postMessage('changed')
      channel.close()
    }
  }
  return {state,changed}
}
