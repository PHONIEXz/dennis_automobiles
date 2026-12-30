import { useRef, useState } from 'react'
import { customer } from '../pages/Access'
import { vehicles } from '../data/vehicles'

function key() {
  return 'demo-reservations:' + customer().email
}

export function readReservations() {
  const records = JSON.parse(sessionStorage.getItem(key()) || '[]')
  if (!Array.isArray(records)) throw new Error('Invalid history')
  return records
}

export function Reservations() {
  const [error, setError] = useState('')
  const [revision, refresh] = useState(0)
  let records
  try {
    records = readReservations()
  } catch {
    return <p>Unable to load demo reservations.</p>
  }
  function cancel(reference) {
    try {
      const updated = readReservations().map(item => item.reference === reference ? { ...item, cancelled: true } : item)
      sessionStorage.setItem(key(), JSON.stringify(updated))
      refresh(revision + 1)
    } catch {
      setError('Unable to cancel. Please try again.')
    }
  }
  return <>
    <p>Eligible returning customers can request up to 30 days. Holds start after dealership approval.</p>
    {error && <p role="alert">{error}</p>}
    {!records.length && <p>No demo reservations yet.</p>}
    <ul className="internal-records">{records.map(item => <li key={item.reference}>
      <div><h3>{vehicles.find(car => car.id === item.id)?.name}</h3>
        <p>{item.reference} · {item.days} days · {item.cancelled ? 'Cancelled' : 'Awaiting approval'} · Demo</p>
      </div>
      {!item.cancelled && <button className="collection-option" onClick={() => cancel(item.reference)}>Cancel request</button>}
    </li>)}</ul>
  </>
}

export default function Reservation({ car }) {
  const dialog = useRef(null)
  const [days, setDays] = useState('7')
  const [review, setReview] = useState(false)
  const [reference, setReference] = useState('')
  const [error, setError] = useState('')
  const eligible = customer()?.returning === true
  function check(save = false) {
    setError('')
    try {
      const records = readReservations()
      const existing = records.find(item => item.id === car.id && !item.cancelled)
      if (existing || !save) return setReference(existing?.reference || '')
      if (!eligible || !Number.isInteger(+days) || +days < 1 || +days > 30) return
      const record = { id: car.id, days: +days, reference: 'RS-' + crypto.randomUUID().slice(0, 8).toUpperCase() }
      sessionStorage.setItem(key(), JSON.stringify([record, ...records]))
      setReference(record.reference)
    } catch {
      setError('Unable to access demo reservations. Check browser storage.')
    }
  }
  return <>
    <button className="reserve-button" onClick={() => {
      setReview(false)
      check()
      dialog.current.showModal()
    }}>Make a reservation</button>
    <dialog ref={dialog} className="order-dialog" aria-label="Reservation">
      <h2>{reference ? 'Awaiting approval' : review ? 'Review reservation' : 'Make a reservation'}</h2>
      <strong>{car.year} {car.name} · {car.location}</strong>
      <p>Demo only. This request stays in this tab and does not hold the vehicle.</p>
      {!eligible ? <p>Reservations are for eligible returning customers. You can still place an order directly.</p>
        : reference ? <><p>Reference · {reference}</p><a href="/customer?section=reservations">View my reservations →</a></>
        : review ? <>
          <p>Requested hold · {days} {days === '1' ? 'day' : 'days'} from dealership approval.</p>
          <button className="primary-btn" onClick={() => check(true)}>Confirm demo request</button>
          <button onClick={() => setReview(false)}>Edit duration</button>
        </> : <form onSubmit={event => { event.preventDefault(); setReview(true) }}>
          <label>Hold duration (1–30 days)<input type="number" min="1" max="30" required value={days} onChange={e => setDays(e.target.value)} /></label>
          <button className="primary-btn">Review reservation</button>
        </form>}
      {error && <p role="alert">{error}</p>}
      <button className="order-close" onClick={() => dialog.current.close()}>Close</button>
    </dialog>
  </>
}
