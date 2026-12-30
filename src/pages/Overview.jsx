import { CalendarDays, ShoppingBag } from 'lucide-react'
import { readOrders } from '../components/Order'
import { readReservations } from '../components/Reservation'
import { vehicles, formatPrice } from '../data/vehicles'
import { customer } from './Access'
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
    <a className="text-link" href={history.length ? href : '/catalogue'}>{history.length ? (reservation ? 'Manage reservations' : 'View all orders') : 'Browse vehicles'} →</a>
  </article>
}

export default function Overview() {
  return <div className="activity-grid"><Summary /><Summary reservation /></div>
}
