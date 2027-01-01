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
    {info && <Deletion email={info.email}/>}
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

function Deletion({email}) {
  const [sent,setSent]=useState(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function run(data) {
    setBusy(true)
    setError('')
    try {
      if (!data) {
        await request('auth/deletion-code',{})
        setSent(true)
      } else {
        await request('auth/delete-account',data)
        for (const key of Object.keys(sessionStorage)) if (key.endsWith(':'+email) || key.startsWith('dashboard:'+email+':')) sessionStorage.removeItem(key)
        location.replace('/')
      }
    } catch(e) {setError(e.message)}
    finally {setBusy(false)}
  }
  return <details className="service-detail">
    <summary>Delete account</summary>
    <form className="service-form" onSubmit={e=>{
      e.preventDefault()
      if (confirm('Permanently delete your account and sign out everywhere?')) run(Object.fromEntries(new FormData(e.currentTarget)))
    }}>
      <p>This permanently removes your account, saved vehicles, browsing history, enquiries, support conversations, inspections and sourcing requests. Open conversations will close.</p>
      <p>Download any confirmations first. The dealership retains completed sales without your account or contact details. Administrative logs and aggregate reporting remain.</p>
      <button type="button" className="text-link" disabled={busy} onClick={()=>run()}>{sent?'Send a new code':'Email me a deletion code'}</button>
      {sent && <>
        <p>Check {email}. The latest code works here for 15 minutes.</p>
        <label>Deletion code<input name="code" autoComplete="one-time-code" required/></label>
        <label>Type DELETE to confirm<input name="confirm" pattern="DELETE" required/></label>
        <button className="primary-btn" style={{background:'#90283e'}} disabled={busy}>Permanently delete account</button>
      </>}
      {error && <p role="alert">{error}</p>}
    </form>
  </details>
}
