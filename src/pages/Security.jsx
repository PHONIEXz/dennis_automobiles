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
    {info && (info.google ? <section className="service-form"><h2>Password</h2>
      <p>Your password is managed by Google.</p>
      <a className="text-link" href="https://myaccount.google.com/security" target="_blank" rel="noreferrer">Manage Google security ↗</a>
    </section> : <PasswordForm/>)}
  </>
}

function PasswordForm() {
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  async function submit(event) {
    event.preventDefault()
    const {current,password,repeat}=Object.fromEntries(new FormData(event.currentTarget))
    if (password!==repeat) return setError('The new passwords do not match.')
    setBusy(true)
    setError('')
    try {
      await request('auth/password',{current,password})
      location.replace('/login?changed=1&next=/customer')
    } catch(e) {setError(e.message);setBusy(false)}
  }
  return <form className="service-form" onSubmit={submit}>
    <h2>Change password</h2>
    <p>Use 15–128 characters. Changing your password signs you out everywhere.</p>
    {[['current','Current password'],['password','New password'],['repeat','Confirm new password']].map(([name,label])=>
      <label key={name}>{label}<input name={name} type="password" required minLength={15} maxLength={128}
        autoComplete={name==='current'?'current-password':'new-password'}/></label>)}
    {error && <p role="alert">{error}</p>}
    <button className="primary-btn" disabled={busy}>Change password and sign out</button>
  </form>
}
