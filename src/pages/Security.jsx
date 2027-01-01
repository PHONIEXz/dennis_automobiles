import {useState,useEffect} from 'react'
import {request} from '../inventory'
import {wat} from '../fulfilment'

export default function Security() {
  const [info,setInfo]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  async function refresh(action) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (action==='all') {
        await request('auth/logout-all',{})
        return location.replace('/login')
      }
      if (action==='others') {
        await request('auth/logout-others',{})
        setNotice('Other sessions signed out.')
      }
      setInfo(await request('auth/security'))
    } catch(e) {setError(e.message)}
    finally {setBusy(false)}
  }
  useEffect(()=>{refresh()},[])
  return <>
    <section className="service-form">
      <h2>Sign-in and sessions</h2>
      {info && <>
        <p>{info.email} · {info.google?'Google':'Email and password'}</p>
        <p>This session expires {wat(info.expiresAt)}.</p>
        <p>{info.others} other active {info.others===1?'session':'sessions'}</p>
        {info.others>0 && <button className="primary-btn" disabled={busy} onClick={()=>refresh('others')}>Sign out other sessions</button>}
        <button className="text-link" disabled={busy} onClick={()=>confirm('Sign out everywhere, including here?') && refresh('all')}>Sign out everywhere</button>
      </>}
      <button className="text-link" disabled={busy} onClick={()=>refresh()}>{busy?'Checking…':'Refresh sessions'}</button>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
    </section>
  </>
}
