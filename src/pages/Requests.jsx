import { useState } from 'react'
import { stock } from '../data/catalogue'
import { formatPrice } from '../data/vehicles'
import { requests, storeRequest, suitable } from '../data/sourcing'
import { Inspection } from './BuyerTools'
import './requests.css'

export default function Requests() {
  const [rows, setRows] = useState(() => {
    try { return requests() } catch { return null }
  })
  const [error, setError] = useState('')
  function change(row, status) {
    try {
      const followUp = status === 'Sourcing' ? new Date(Date.now()+86400000).toLocaleDateString('en-GB',{timeZone:'Africa/Lagos'}) : ''
      setRows(storeRequest({...row, status, followUp}))
      setError('')
    } catch { setError('Unable to save this change. Enable browser storage and try again.') }
  }
  return <div className="sourcing">
    <p>Sample activity in this tab. No messages, payments or holds are made.</p>
    <a className="text-link" href="/request-vehicle">Request a Vehicle →</a>
    {!rows && <p role="alert">Cannot read requests. Check browser storage and reload.</p>}
    {error && <p role="alert">{error}</p>}
    {rows?.length === 0 && <p>No requests yet. Try a Toyota Corolla in Lagos with a ₦12m budget.</p>}
    {rows?.map(row => {
      const status = row.status || 'Received'
      const matches = stock.filter(car => suitable(car,row))
      return <article key={row.reference}>
        <header><strong>{row.reference}</strong><span role="status">{status}</span></header>
        <h3>{row.vehicle} · {row.year || 'Any year'}</h3>
        <p>Up to {formatPrice(Number(row.budget))} · {row.condition} · {[row.town,row.state].filter(Boolean).join(', ')}</p>
        <p>{row.timing} · {row.channel} · {row.flexibility || 'Check preferences'}</p>
        <p>{row.preferences}</p>
        {status !== 'Closed' && <>
          {status === 'Received' && row.consent && <button onClick={()=>change(row,'Sourcing')}>Simulate owner follow-up</button>}
          {!row.consent && <p>Refine your request to allow follow-up.</p>}
          {status === 'Sourcing' && <>
            <p>Next follow-up by {row.channel} · {row.followUp} (WAT)</p>
            {matches.length ? <button onClick={()=>change(row,'Matches ready')}>Preview proposed matches</button>
              : <p>No available sample matches these details. Keep the search open or refine your requirements.</p>}
          </>}
          {status === 'Matches ready' && <>
            <p>Check the area and must-haves with the dealer before travelling.</p>
            {matches.map(car=><section key={car.id}>
              <img src={car.image} alt={car.name} loading="lazy"/>
              <a href={'/vehicles/'+car.id}>{car.year} {car.name} →</a>
              <p>{formatPrice(car.price)} · {car.town}, {car.location}</p>
              <Inspection car={car} sourcingRef={row.reference}/>
            </section>)}
          </>}
          <footer><a href={'/request-vehicle?refine='+encodeURIComponent(row.reference)}>Refine request</a>
            <button onClick={()=>{if(confirm('Close this sourcing request? Existing inspections stay unchanged.')) change(row,'Closed')}}>Close request</button>
          </footer>
        </>}
      </article>
    })}
  </div>
}
