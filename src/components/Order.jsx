import LiveOrder from './LiveOrder'
import {live} from '../inventory'
import { Tracking, profile } from '../pages/Services'
import Reservation from './Reservation'
import { useRef, useState } from 'react'
import { formatPrice, vehicles } from '../data/vehicles'
import { customer } from '../pages/Access'
import './order.css'

function orderKey() {
  return 'demo-orders:' + customer().email
}

export function readOrders() {
  const orders = JSON.parse(sessionStorage.getItem(orderKey()) || '[]')
  if (!Array.isArray(orders)) throw new Error('Invalid order history')
  return orders
}

export function Orders() {
  let orders
  try {
    orders = readOrders()
  } catch {
    return <p role="alert">Your demo orders could not be loaded.</p>
  }
  if (!orders.length) return <p>Choose “Place an order” on a vehicle to start a demo order.</p>
  return <ul className="internal-records">
    {orders.map(order => {
      const car = vehicles.find(item => item.id === order.id)
      return <li key={order.reference}>
        <div>
          <h3>{car ? car.year + ' ' + car.name : 'Previous listing'}</h3>
          <p>{order.reference} · {formatPrice(order.price)} · {order.method} {order.state}</p>
        </div>
        <Tracking order={order} />
      </li>
    })}
  </ul>
}

export default function Order({car}) {
  return live ? (car.managed && car.availability==="Available" ? <LiveOrder car={car}/> : null) : <DemoOrder car={car}/>
}

function DemoOrder({ car }) {
  const dialog = useRef(null)
  const [method, setMethod] = useState('Garage collection')
  const [reference, setReference] = useState('')
  const [error, setError] = useState('')

  function save(event) {
    event.preventDefault()
    try {
      const orders = readOrders()
      const existing = orders.find(order => order.id === car.id)
      if (existing) return setReference(existing.reference)
      const state = new FormData(event.currentTarget).get('state') || car.location
      const order = {
        id: car.id, price: car.price, method, state,
        reference: 'DA-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
      }
      sessionStorage.setItem(orderKey(), JSON.stringify([order, ...orders]))
      setReference(order.reference)
    } catch {
      setError('Unable to save. Allow browser storage and try again.')
    }
  }

  function open() {
    setError('')
    try {
      setReference(readOrders().find(order => order.id === car.id)?.reference || '')
    } catch {
      setError('Unable to load your orders. Check browser storage.')
    }
    dialog.current.showModal()
  }

  return <>
    <button type="button" className="primary-btn order-start" onClick={open}>Place an order</button>
    <Reservation car={car} />
    <dialog ref={dialog} className="order-dialog" aria-label="Review order">
      <h2>{reference ? 'Demo order saved' : 'Review your order'}</h2>
      <strong>{car.year} {car.name}</strong>
      <p>{car.condition} · {car.location}</p>
      <p>Price · {formatPrice(car.price)}</p>
      <p>This preview saves your order in this tab only. No payment, vehicle hold or message to the dealership.</p>
      {reference ? <>
        <p role="status">Reference · {reference}</p>
        <a href="/orders">View my orders →</a>
      </> : <form onSubmit={save}>
        <label>Handover
          <select value={method} onChange={event => setMethod(event.target.value)}>
            <option>Garage collection</option>
            <option>Home delivery</option>
          </select>
        </label>
        {method === 'Home delivery' && <>
          <label>Delivery state
            <select name="state" defaultValue={profile().state || car.location}>
              <option>Lagos</option><option>Oyo</option><option>Ogun</option>
            </select>
          </label>
          <p>Delivery charges require a separate quote.</p>
        </>}
        {error && <p role="alert">{error}</p>}
        <button className="primary-btn">Confirm demo order</button>
      </form>}
      <button className="order-close" onClick={() => dialog.current.close()}>{reference ? 'Close' : 'Cancel'}</button>
    </dialog>
  </>
}
