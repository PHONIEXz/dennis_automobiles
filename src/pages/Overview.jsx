import {live} from '../inventory'
import { CalendarDays, ShoppingBag } from 'lucide-react'
import { readOrders } from '../components/Order'
import { readReservations } from '../components/Reservation'
import { vehicles, formatPrice } from '../data/vehicles'
import { customer, customerKey } from './Access'
import { requests } from '../data/sourcing'
import { ArrowUpRight, CalendarCheck, Search } from 'lucide-react'
import './overview.css'

function Summary({ reservation = false }) {
  const Icon = reservation ? CalendarDays : ShoppingBag
  const label = reservation ? 'Reservations' : 'Orders'
  const href = reservation ? '/customer?section=reservations' : '/orders'
  let history
  try {
    history = reservation ? readReservations() : readOrders()
  } catch {
    return <p role="alert">Could not load {label.toLowerCase()}. <a href={href}>Try again</a></p>
  }
  const active = history.filter(item => !item.cancelled)
  const latest = active[0]
  const car = vehicles.find(vehicle => vehicle.id === latest?.id)
  const cancelled = history.length - active.length
  return <article className="activity-card">
    <header><Icon size={20} />{label}<strong>{active.length} {reservation ? 'pending' : 'total'}</strong></header>
    {latest ? <>
      {car && <img src={car.image} alt="" />}
      <h3>{car ? car.year + ' ' + car.name : 'Previous listing'}</h3>
      <p>{reservation ? latest.days + (latest.days === 1 ? ' day' : ' days') + ' · Awaiting approval' : formatPrice(latest.price) + ' · ' + latest.method + ' ' + latest.state}</p>
      <small>{latest.reference}</small>
    </> : <p>{!reservation ? 'Choose “Place an order” in the catalogue to get started.' : customer().returning ? 'Request a hold for up to 30 days from a vehicle listing.' : 'Only eligible returning customers can request a hold. You can order directly.'}</p>}
    {cancelled > 0 && <small>{cancelled} cancelled</small>}
    <a className="text-link" href={history.length ? href : reservation ? '/catalogue?availability=Available' : '/catalogue'}>{history.length ? (reservation ? 'Manage reservations' : 'View all orders') : (reservation ? 'See available cars' : 'Explore catalogue')} →</a>
  </article>
}

function stored(key) {
  try {
    const items = JSON.parse(sessionStorage.getItem(customerKey(key)) || '[]')
    return Array.isArray(items) ? items : []
  } catch { return [] }
}

export default function Overview({shortlist,change,activity}) {
  const recent = stored('recent').map(id=>vehicles.find(v=>v.id===id)).filter(Boolean)
  const picks = shortlist.length ? shortlist : recent.length ? recent : vehicles.filter(v=>v.availability==='Available')
  const more = shortlist.length ? 'Saved vehicles' : recent.length ? 'Recently viewed' : null
  const today = new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Lagos'})
  const inspection = (live ? (activity?.bookings || []).filter(b=>!b.cancelledAt) : stored('inspections')).filter(item=>item.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0]
  let active
  try { active = live ? activity?.requests.find(r=>r.status!=='CLOSED') : requests().find(row=>row.status!=='Closed') } catch { active = null }
  return <>
    <div className="activity-grid">{live ? <>
      <article className="activity-card"><header><Search size={20}/>Latest enquiry</header>
        <p>{activity===undefined?'Loading…':activity===null?'Activity unavailable':activity.enquiries[0]?.message.slice(0,100) || 'No enquiries yet.'}</p>
        <button className="text-link" onClick={()=>change('Enquiries')}>View enquiries →</button></article>
      <article className="activity-card"><header><CalendarDays size={20}/>Saved vehicles</header>
        <p>{shortlist.length ? shortlist.length+' saved to your account' : 'Tap the heart on a vehicle to save it.'}</p>
        <button className="text-link" onClick={()=>change('Saved vehicles')}>View saved vehicles →</button></article>
    </> : <><Summary /><Summary reservation /></>}</div>
    <div className="desk-actions">
      <button onClick={()=>change('Requests')}><Search/><span>Vehicle requests<small>{active ? active.vehicle+' · '+(active.status || 'Received') : 'Find a car outside the catalogue'}</small></span><ArrowUpRight/></button>
      <button onClick={()=>change('Inspections')}><CalendarCheck/><span>Inspections<small>{inspection ? inspection.date+' · '+inspection.area : 'View your inspection schedule'}</small></span><ArrowUpRight/></button>
    </div>
    <div className="desk-heading"><h2>{more || 'Available now'}</h2>
      {more ? <button onClick={()=>change(more)}>View all →</button> : <a href="/catalogue">Full catalogue →</a>}
    </div>
    <div className="desk-picks">{picks.slice(0,3).map(car=><a key={car.id} href={'/vehicles/'+car.id}>
      <img src={car.image} alt=""/>
      <div><strong>{car.year} {car.name}</strong><span>{formatPrice(car.price)} · {car.location}</span></div>
    </a>)}</div>
  </>
}
