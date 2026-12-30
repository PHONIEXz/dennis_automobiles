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
  return read(sessionKey)
}

// Older, unscoped demo records cannot be attributed to a particular buyer.
export function customerKey(field) {
  return field + ':' + (customer()?.email || 'guest')
}

export function signOut() {
  sessionStorage.removeItem(sessionKey)
  location.replace('/')
}

export function Access({ signup = false, destination = '/home' }) {
  const [error, setError] = useState('')
  const account = read(accountKey) || sample
  const other = (signup ? '/login' : '/signup') + '?next=' + encodeURIComponent(destination)
  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = data.get('email').trim().toLowerCase()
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
        <h1 id="account-heading">{signup ? 'Create your account' : 'Welcome back'}</h1>
        <p>{signup ? 'Explore the full catalogue, save cars and book inspections.' : 'Log in to see your saved cars and upcoming inspections.'}</p>
        <form onSubmit={submit} onChange={() => setError('')}>
          {signup && <label>First name
            <span><UserRound /><input name="name" maxLength={35} placeholder="Tomi" required /></span>
          </label>}
          <label>Email address
            <span><Mail /><input name="email" type="email" defaultValue={signup ? '' : account.email} placeholder="tomi@example.com" required /></span>
          </label>
          <label>Demo code
            <span><KeyRound /><input name="code" inputMode="numeric" maxLength={6} required placeholder="6-digit code" aria-describedby="demo-note" /></span>
          </label>
          <small id="demo-note">For this preview, use sample details and code <strong>246810</strong>.</small>
          {error && <p role="alert">{error}</p>}
          <button>{signup ? 'Create account' : 'Log in'} <ArrowRight size={18} /></button>
        </form>
        <footer>{signup ? 'Already have an account?' : 'New to Dennis Automobiles?'} <a href={other}>{signup ? 'Log in' : 'Sign up'}</a></footer>
      </section>
    </div>
  </main>
}

export function Featured() {
  return <section id="inventory" className="section-pad guest-cars">
    <h2>Featured vehicles</h2>
    <p>Sample listings · AI illustrations · Sign up or log in for full details and prices.</p>
    <div className="vehicle-grid">
      {vehicles.filter(car => car.featured).slice(0, 3).map(car =>
        <a key={car.id} className="vehicle-card" href={'/login?next=/vehicles/' + car.id}>
          <div className="vehicle-image-wrap"><img src={car.image.replace('w=1400', 'w=640')} alt="" loading="lazy" /></div>
          <div className="vehicle-card-body">
            <small>{car.location} · {car.condition}</small>
            <h3>{car.year} {car.name} ↗</h3>
          </div>
        </a>)}
    </div>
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
