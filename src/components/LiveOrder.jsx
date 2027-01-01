import {useRef,useState} from 'react'
import {profile} from '../inventory'
import {formatPrice} from '../data/vehicles'
import {useSubmission} from '../workflows'
import './order.css'

export default function LiveOrder({car,orderOnly=false}) {
  const dialog = useRef(null)
  const [kind,setKind] = useState('')
  function open(path) {
    setKind(path)
    dialog.current.showModal()
  }
  return <>
    <button type="button" className="primary-btn order-start" onClick={()=>open('orders')}>Place an order</button>
    {!orderOnly && <button type="button" className="reserve-button" onClick={()=>open('reservations')}>Request reservation</button>}
    <dialog className="order-dialog" aria-label="Request review" ref={dialog} onClose={()=>setKind('')}>
      {kind && <Review kind={kind} car={car} close={()=>dialog.current.close()}/>}
    </dialog>
  </>
}

function Review({kind,car,close}) {
  const hold = kind==='reservations'
  const [delivery,setDelivery] = useState(false)
  const [result,setResult] = useState(null)
  const {send,busy,error} = useSubmission(kind)
  function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (hold) data.days=Number(data.days)
    send({...data,vehicleId:car.id,price:car.price},setResult)
  }
  return <>
    <h2>{hold?'Reservation':'Order'} {result?'received':'details'}</h2>
    <strong>{car.name} · {formatPrice(car.price)}</strong>
    {result ? <p role="status">Reference {result.id.slice(0,10).toUpperCase()} · {result.status}<br/>
      <a href={'/customer?section='+kind}>View my {kind} →</a></p> :
      hold && !profile?.returning ? <p>Reservations are for returning customers. If you previously bought from us, contact the dealership to verify your purchase.</p> :
      <form onSubmit={submit}>
        <label>Phone number<input name="phone" type="tel" autoComplete="tel" placeholder="08012345678" defaultValue={profile?.phone} required/></label>
        {hold ? <label>Days from approval (1–30)<input name="days" type="number" min="1" max="30" defaultValue="7" required/></label> : <>
          <label>Handover<select name="method" onChange={e=>setDelivery(e.target.value==='Home delivery')}>
            <option>Garage collection</option><option>Home delivery</option>
          </select></label>
          {delivery && <>
            <label>Delivery state<select name="state" defaultValue={profile?.state || 'Lagos'}><option>Lagos</option><option>Ogun</option><option>Oyo</option></select></label>
            <label>Delivery address<input name="address" defaultValue={profile?.address} required minLength={3} maxLength={160}/></label>
            <p>Delivery charges require a separate quote.</p>
          </>}
        </>}
        <p>Subject to dealership approval. Submitting does not secure the vehicle. No payment is taken.</p>
        {error && <p role="alert">{error}</p>}
        <button className="primary-btn" disabled={busy}>{busy?'Sending…':hold?'Submit reservation':'Submit order'}</button>
      </form>}
    <button type="button" className="order-close" onClick={close}>Close</button>
  </>
}
