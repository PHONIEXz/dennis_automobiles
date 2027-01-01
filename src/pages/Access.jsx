import GoogleLogin from './GoogleLogin'
import { live,samples,profile,request } from '../inventory'
import { useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, CarFront, LayoutDashboard, Mail, UserRound, KeyRound } from 'lucide-react'
import { vehicles } from '../data/vehicles'
import './access.css'

const sessionKey = 'dennis-demo-customer'
const accountKey = 'dennis-demo-profile'
const sample = { name: 'Tomi', email: 'tomi@example.com', returning: true }

function read(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key))
  } catch {
    return null
  }
}

export function customer() {
  return live ? profile : read(sessionKey)
}

// Older, unscoped demo records cannot be attributed to a particular buyer.
export function customerKey(field) {
  return field + ':' + (customer()?.email || 'guest')
}

export async function signOut() {
  if (live) {
    try { await request('auth/logout',{}) }
    catch { return location.reload() }
  }
  sessionStorage.removeItem(sessionKey)
  location.replace('/')
}

export function Access({ signup = false, destination = '/home' }) {
  const [error, setError] = useState('')
  const reset = live && !signup && new URLSearchParams(location.search).has("reset")
  const [sent,setSent] = useState(false)
  const [busy,setBusy] = useState(false)
  const account = live ? {email:''} : read(accountKey) || sample
  const other = (signup ? '/login' : '/signup') + '?next=' + encodeURIComponent(destination)
  async function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = data.get('email').trim().toLowerCase()
    if (live) {
      setBusy(true)
      try {
        if ((signup || reset) && !sent) {
          await request('auth/email',{email,purpose:reset?'reset':'register'})
          return setSent(true)
        }
        const password = data.get('password')
        if (reset) await request("auth/reset",{code:data.get("code").trim(),password})
        if (signup) await request('auth/register',{code:data.get('code').trim(),name:data.get('name'),password})
        await request('auth/login',{email,password})
        return location.replace(destination)
      } catch (e) { setError(e.message) }
      finally { setBusy(false) }
      return
    }
    const name = signup ? data.get('name').trim() : account.name
    if (!name) return setError('Enter a first name.')
    if (!signup && email !== account.email) return setError('Use the demo email shown above or sign up in this tab.')
    if (data.get('code') !== '246810') return setError('Use the six-digit demo code 246810.')
    try {
      const profile = JSON.stringify({ name, email, returning: !signup && account.returning === true })
      if (signup) sessionStorage.setItem(accountKey, profile)
      sessionStorage.setItem(sessionKey, profile)
      location.replace(destination)
    } catch {
      setError('Enable browser storage to try this preview.')
    }
  }
  return <main className="account-page">
    <header>
      <a href="/"><ArrowLeft size={16} /> Back to home</a>
    </header>
    <div className="account-layout">
      <section aria-labelledby="account-heading">
        <h1 id="account-heading">{reset ? 'Reset your password' : signup ? 'Create your account' : 'Welcome back'}</h1>
        {live && new URLSearchParams(location.search).has("changed") && <p role="status">Password updated. Sign in with your new password.</p>}
        <p>{reset ? 'Enter your email to request a single-use reset code.' : signup ? 'Explore the full catalogue, save cars and book inspections.' : 'Log in to see your saved cars and upcoming inspections.'}</p>
        {live && !reset && !sent && <GoogleLogin destination={destination}/>}
        <form onSubmit={submit} onChange={() => setError('')}>
          {signup && <label>First name
            <span><UserRound /><input name="name" maxLength={35} placeholder="Tomi" required /></span>
          </label>}
          <label>Email address
            <span><Mail /><input name="email" type="email" readOnly={sent} defaultValue={signup ? '' : account.email} placeholder="tomi@example.com" required /></span>
          </label>
          {live ? <>
            {sent && <small>If eligible, check your inbox for a code. It expires in 15 minutes.</small>}
            {sent && <label>Email verification code<span><KeyRound/><input name="code" required /></span></label>}
            {((!signup && !reset) || sent) && <label>{reset?'New password':'Password'}<span><KeyRound/><input type="password" name="password" minLength={15} maxLength={128} placeholder="At least 15 characters" required /></span></label>}
          </> : <><label>Demo code
            <span><KeyRound /><input name="code" inputMode="numeric" maxLength={6} required placeholder="6-digit code" aria-describedby="demo-note" /></span>
          </label>
          <small id="demo-note">For this preview, use sample details and code <strong>246810</strong>.</small></>}
          {error && <p role="alert">{error}</p>}
          <button disabled={busy}>{(signup || reset) && live && !sent ? 'Email me a code' : reset ? 'Reset and sign in' : signup ? 'Create account' : 'Log in'} <ArrowRight size={18} /></button>
        </form>
        {live && !signup && <footer><a href={'/login?'+(reset?'':'reset=1&')+'next='+encodeURIComponent(destination)}>{reset?'Back to login':'Forgot password?'}</a></footer>}
        {live && <small>We use your name and email for account access and your requests. Google sign-in and email passwords are separate. Use the same method each time. To delete your account, open Security in your dashboard. For privacy questions, contact <a href="mailto:paulexdavid15@gmail.com">paulexdavid15@gmail.com</a>.</small>}
        <footer>{signup ? 'Already have an account?' : 'New to Dennis Automobiles?'} <a href={other}>{signup ? 'Log in' : 'Sign up'}</a></footer>
      </section>
    </div>
  </main>
}

const photos = {
  1: {file:'gle.jpg', model:'2019 Mercedes-Benz GLE 450', author:'Vauxford', license:'4.0', source:'https://commons.wikimedia.org/wiki/File:2019_Mercedes-Benz_GLE_450_AMG_Line_Premium%2B_4MATIC_3.0_Front.jpg'},
  2: {file:'camry.jpg', model:'2022 Toyota Camry Hybrid XLE', author:'Elise240SX', license:'4.0', source:'https://commons.wikimedia.org/wiki/File:2022_Toyota_Camry_Hybrid_XLE_in_Midnight_Black_Metallic%2C_Front_Right%2C_12-25-2021.jpg'},
  3: {file:'sport.jpg', model:'2020 Range Rover Sport SVR', author:'Mr.choppers', license:'3.0', source:'https://commons.wikimedia.org/wiki/File:2020_Range_Rover_Sport_SVR_in_Verbier_Silver%2C_front_right.jpg'}
}

export function Featured() {
  return <section id="inventory" className="section-pad guest-cars">
    <h2>Featured vehicles</h2>
    <p>Explore our selection of SUVs and saloons. Sign in to see prices and full specifications.</p>
    <div className="vehicle-grid">
      {vehicles.filter(car => car.managed ? car.featured || !vehicles.some(v=>v.featured) : car.featured && photos[car.id]).slice(0, 3).map(car =>
        <a key={car.id} className="vehicle-card" href={'/login?next=/vehicles/' + car.id}>
          <div className="vehicle-image-wrap"><img src={car.managed ? car.image : '/featured/'+photos[car.id].file} alt={car.managed ? car.name : photos[car.id].model+' reference photo'} loading="lazy" /></div>
          <div className="vehicle-card-body">
            <small>{!car.managed && 'Sample · '}{car.location} · {car.condition}</small>
            <h3>{car.year} {car.name} ↗</h3>
          </div>
        </a>)}
    </div>
    {live && !vehicles.length && <p>No vehicles are available right now.</p>}
    {samples && <div className="featured-note">Sample listings · Reference photos may differ in year and trim.
      <details>
        <summary>Photo credits</summary>
        {Object.values(photos).map(photo=><div key={photo.file}>
          <a href={photo.source}>{photo.model}</a> by {photo.author} · Wikimedia Commons · <a href={'https://creativecommons.org/licenses/by-sa/'+photo.license+'/'}>CC BY-SA {photo.license}</a>
        </div>)}
      </details>
    </div>}
    <a className="primary-btn" href="/signup?next=/home">View more cars <ArrowUpRight size={16} /></a>
  </section>
}

export function MemberWelcome({ name }) {
  return <section className="member-welcome">
    <div className="eyebrow">Lagos · Oyo · Ogun</div>
    <h1>Welcome, {name}</h1>
    <p>Find your next car or check your orders, reservations and inspections.</p>
    <nav className="welcome-actions" aria-label="Customer shortcuts">
      <a className="primary-btn" href="/catalogue"><CarFront size={18} /> Full Catalogue</a>
      <a className="dashboard-link" href="/customer"><LayoutDashboard size={18} /> Customer Dashboard</a>
    </nav>
  </section>
}
