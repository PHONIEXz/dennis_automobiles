import WhatsAppLink from './WhatsAppLink'
import {orderCommitment,policyVersion} from '../../backend/src/order-policy'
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
    {!orderOnly && <div className="buyer-options">
      <button type="button" className="reserve-button" onClick={()=>open('reservations')}>Request reservation</button>
      <WhatsAppLink car={car}/>
    </div>}
    <button type="button" className="primary-btn order-start" onClick={()=>open('orders')}>Place an order</button>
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
    else {
      data.whatsappConsent=data.whatsappConsent==='on'
      if (data.intent.trim().split(/\s+/).length<3 || data.intent.trim().length<15) {
        const field=event.currentTarget.elements.intent
        field.setCustomValidity('Please add at least three words and 15 characters.')
        return field.reportValidity()
      }
    }
    send({...data,vehicleId:car.id,price:car.price},setResult)
  }
  return <>
    <h2>{hold?'Reservation':'Order'} {result?'received':'details'}</h2>
    <strong>{car.name} · {formatPrice(car.price)}</strong>
    {result ? <p role="status">Reference {result.id.slice(0,10).toUpperCase()} · {result.status}<br/>
      <a href={'/customer?section='+kind}>{hold?'View my reservations':'Open Orders to message the dealership'} →</a></p> :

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
          <label>What would you like to arrange?
            <textarea name="intent" required minLength={15} maxLength={600} rows={3}
              onInput={e=>e.currentTarget.setCustomValidity('')}
              placeholder="For example, I can visit on Saturday to inspect the car before collection."/>
          </label>
          <p>For general questions, use an enquiry instead. This private conversation is for this purchase only.</p>
          <label className="order-consent"><input type="checkbox" name="whatsappConsent"/>
            <span>The dealership may message or call me on WhatsApp about this order (optional).</span></label>
          <label className="order-consent"><input type="checkbox" required name="policyVersion" value={policyVersion}/>
            <span>{orderCommitment} I accept the <a href="/terms" target="_blank" rel="noopener">terms</a> and
              {' '}<a href="/privacy" target="_blank" rel="noopener">privacy policy</a>.</span></label>
        </>}
        <p>{hold?'Your hold starts only after dealership approval. ':''}No payment is taken.</p>
        {error && <p role="alert">{error}</p>}
        <button className="primary-btn" disabled={busy}>{busy?'Sending…':hold?'Submit reservation':'Submit order'}</button>
      </form>}
    <button type="button" className="order-close" onClick={close}>Close</button>
  </>
}
