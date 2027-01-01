import {useEffect,useRef,useState} from 'react'
import {request} from '../inventory'

let loading
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve()
  return loading ??= new Promise((resolve,reject)=>{
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.onload = resolve
    script.onerror = reject
    document.head.append(script)
  })
}

export default function GoogleLogin({destination}) {
  const container = useRef(null)
  const [owner,setOwner] = useState(false)
  const [error,setError] = useState('')
  useEffect(()=>{
    let active = true
    async function start() {
      await loadGoogle()
      if (!active) return
      const {clientId,nonce} = await request('auth/google/challenge',{})
      if (!active) return
      const id = window.google.accounts.id
      id.initialize({client_id:clientId,nonce,auto_select:false,callback:async ({credential})=>{
        setOwner(false)
        setError('')
        try {
          await request('auth/google',{credential})
          location.replace(destination)
        } catch (e) {
          if (e.code==='OWNER_ACCOUNT') {
            setOwner(true)
            setError(e.message)
          } else setError('Google sign-in failed. Refresh to retry or use your existing email login.')
        }
      }})
      id.renderButton(container.current,{theme:'outline',size:'large',text:'continue_with',width:Math.min(400,container.current.clientWidth)})
    }
    start().catch(()=>{if(active) setError('Google sign-in is unavailable. Please use email.')})
    return ()=>{active=false}
  },[destination])
  return <><div ref={container}/>{error && <p role="alert">{error}{owner && <> <a href="https://dennis-automobiles-owner.vercel.app/"><strong>Open owner dashboard →</strong></a></>}</p>}<small>Or continue with email</small></>
}
