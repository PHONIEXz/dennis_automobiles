import {useState} from 'react'
import {ownerRequest} from './useOwnerSession'

const base='auth/owner/'
export function Invite({api}) {
  const [code,setCode]=useState('')
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  async function run(form) {
    if (form && !confirm('Prepare a transfer to '+form.elements.email.value+'? Once completed, your access will end.')) return
    setBusy(true)
    setMessage('')
    try {
      if (!form) {
        await api(base+'cancel','POST',{})
        setCode('')
        setMessage('Pending handover cancelled.')
      } else {
        const data=Object.fromEntries(new FormData(form))
        const result=await api(base+'invite','POST',data)
        form.reset()
        setCode(result.code)
      }
    } catch(e) {setMessage(e.message)}
    finally {setBusy(false)}
  }
  return <details className="handover">
    <summary>Transfer owner access</summary>
    <p>Only use this when handing over the dealership. An accepted transfer signs you out everywhere and replaces your login and authenticator. Use a client email without a customer account.</p>
    {!code ? <form onSubmit={e=>{e.preventDefault();run(e.currentTarget)}}>
      <label>New owner email<input name="email" required type="email" autoComplete="off"/></label>
      <label>Your current password<input name="password" required type="password" autoComplete="current-password"/></label>
      <label>Fresh authenticator code<input name="otp" required inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code"/></label>
      <button disabled={busy}>Create handover code</button>
    </form> : <>
      <p>Share this once through a private channel with the intended client only. Anyone with the code and email can take control. Stay signed in while the client opens the owner sign-in page on their own device and selects Accept handover. The code expires in 15 minutes.</p>
      <label>Private handover code<input readOnly value={code} onFocus={e=>e.target.select()}/></label>
    </>}
    <button disabled={busy} onClick={()=>run(null)}>Cancel pending handover</button>
    <p role="status">{message}</p>
  </details>
}

function newKey() {
  const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>letters[b%32]).join('')
}

export function Claim({back}) {
  const [secret]=useState(newKey)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  async function submit(e) {
    e.preventDefault()
    const {confirm,...data}=Object.fromEntries(new FormData(e.currentTarget))
    if (confirm!==data.password) return setMessage('Your passwords do not match.')
    setBusy(true)
    try {
      await ownerRequest(base+'claim','POST',{...data,secret})
      window.alert('Handover complete. Sign in with your new password and the next authenticator code.')
      location.replace('/')
    } catch(error) {setMessage(error.message);setBusy(false)}
  }
  return <main className="staff entry"><div className="workspace">
    <form className="owner-login" onSubmit={submit}>
      <h1>Accept handover</h1>
      <label>Invited email<input required name="email" type="email" autoComplete="username"/></label>
      <label>Private handover code<input required name="code" autoComplete="off" pattern="[0-9a-f]{64}"/></label>
      <label>New password · 15–128 characters<input required name="password" type="password" autoComplete="new-password" minLength={15} maxLength={128}/></label>
      <label>Repeat password<input required name="confirm" type="password" autoComplete="new-password"/></label>
      <p>Add Dennis Automobiles in your authenticator using this time-based setup key. Keep it private and do not reload this page.</p>
      <code>{secret}</code>
      <label>New authenticator code<input name="otp" required inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code"/></label>
      {message && <p role="alert">{message}</p>}
      <button className="save-listing" disabled={busy}>Accept ownership</button>
      <button type="button" onClick={back} disabled={busy}>Back to sign in</button>
    </form>
  </div></main>
}
