import { live,profile,request } from '../inventory'
import { useSubmission } from '../workflows'
import { customerKey } from '../pages/Access'
import { useEffect, useState } from 'react'
import { vehicles, formatPrice } from '../data/vehicles'

function readList(key) {
  try {
    const list = JSON.parse(sessionStorage.getItem(customerKey(key)) || '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

function writeList(key, items) {
  try {
    sessionStorage.setItem(customerKey(key), JSON.stringify(items))
    return true
  } catch {
    return false
  }
}

export function useRecent(car) {
  useEffect(() => {
    if (car && live) {
      request('account/recent',{listing:car.id}).then(data=>{profile.recent=data.recent}).catch(()=>{})
    } else if (car) {
      const ids = readList('recent').filter(id => id !== car.id)
      writeList('recent', [car.id, ...ids].slice(0, 8))
    }
  }, [car])
}

export function Recent() {
  const [ids, setIds] = useState(() => live ? profile.recent || [] : readList('recent'))
  const [error,setError]=useState('')
  async function clear() {
    if (!live) {if (writeList('recent',[])) setIds([]); return}
    try {
      await request('account/recent',{clear:true})
      profile.recent=[]
      setIds([])
    } catch(e) {setError(e.message)}
  }
  const recent = ids.map(id => vehicles.find(car => car.id === id)).filter(Boolean)
  if (!ids.length) return <p>Open a vehicle listing to see it here.</p>
  return <>
    <div className="shop-row"><span>{live?'Last eight vehicles across your devices':'Viewed in this tab'}</span>
      <button onClick={clear}>Clear history</button>
    </div>
    {error && <p role="alert">{error}</p>}
    <div className="recent-cars">{recent.map(car =>
      <a key={car.id} href={'/vehicles/' + car.id}>
        <img loading="lazy" src={car.image.replace('w=1400', 'w=360')} alt="" />
        <strong>{car.year} {car.name}</strong>
        <span>{formatPrice(car.price)} · {car.location}</span>
      </a>
    )}</div>
  </>
}

export function Comparison() {
  const [pair, setPair] = useState(() => {
    const ids = new URLSearchParams(location.search).get('ids')?.split(',') || []
    return [0, 1].map(index => vehicles.find(car => String(car.id) === ids[index] && ids.indexOf(ids[index]) === index))
  })
  function choose(index, value) {
    const next = [...pair]
    next[index] = vehicles.find(car => String(car.id) === value)
    setPair(next)
    history.replaceState(null, '', '/compare?ids=' + next.map(car => car?.id).join(','))
  }
  const specs = [
    ['Price', car => formatPrice(car.price)],
    ['Availability', car => car.availability],
    ['Engine', car => car.managed ? car.details?.engine || "On request" : car.illustratedVariant],
    ['Drive', car => car.managed ? car.details?.drive || "On request" : car.drive],
    ['Reference consumption', car => (car.details?.consumption ?? car.consumption) ? (car.details?.consumption ?? car.consumption)+' L/100 km' : 'On request'],
    ['Condition', car => car.condition],
    ['State', car => car.location],
    ['Model year', car => car.year],
    ['Mileage', car => car.mileage],
    ['Body type', car => car.type],
    ['Transmission', car => car.transmission],
    ['Fuel', car => car.fuel],
  ]
  return <section className="shop-panel comparison">
    <h1>Compare vehicles</h1>
    <p>Choose two listings to compare side by side.</p>
    <div className="compare-pair">
      {pair.map((car, index) => <div key={index}>
        <label>Vehicle {index + 1}
          <select value={car?.id || ''} onChange={event => choose(index, event.target.value)}>
            <option value="">Choose vehicle</option>
            {vehicles.filter(item => item !== pair[1 - index]).map(item =>
              <option key={item.id} value={item.id}>{item.year} {item.name}</option>)}
          </select>
        </label>
        {car && <a href={'/vehicles/' + car.id}>
          <img src={car.image.replace('w=1400', 'w=600')} alt="" />
          {car.name} ↗
        </a>}
      </div>)}
    </div>
    {pair.every(Boolean) && <>
      <p role="status">Price difference · {formatPrice(Math.abs(pair[0].price - pair[1].price))}</p>
      {specs.map(([label, value]) => <div className="spec-row" key={label}>
        <h2>{label}</h2>
        <div className="compare-pair">{pair.map(car => <span key={car.id}>{value(car)}</span>)}</div>
      </div>)}
    </>}
  </section>
}

function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Lagos' }).format(new Date())
}

export function Inspection({ car, sourcingRef }) {
  const submission = useSubmission('inspections')
  const [message, setMessage] = useState('')
  function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (data.date <= today()) return setMessage('Choose a future date in Nigeria.')
    if (live) return submission.send({...data,vehicleId:car.id,requestId:sourcingRef},()=>setMessage('Inspection requested · Awaiting confirmation'))
    const records = readList('inspections')
    if (records.some(item => item.vehicle === car.id && item.date === data.date && item.time === data.time)) {
      return setMessage('You already have a request for this time. Check your inspections to review it.')
    }
    const record = { ...data, sourcingRef, vehicle: car.id, reference: crypto.randomUUID().slice(0, 8).toUpperCase() }
    if (!writeList('inspections', [record, ...records])) return setMessage('Enable browser storage to save this demo.')
    setMessage('Demo request saved · ' + record.reference + ' · Awaiting confirmation')
  }
  if (live && !car.managed) return <div className="inspection">
    <p>Sample vehicle · Inspections are available for dealership listings only.</p>
    <a href={'/request-vehicle?q='+encodeURIComponent(car.name)}>Request a similar vehicle →</a>
  </div>
  const tomorrow = new Date(today() + 'T00:00:00Z')
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  return <details className="inspection">
    <summary>Book an inspection</summary>
    <p>Choose your preferred viewing time in {car.location} State. {!live && 'This demo saves a request in this tab only.'} The dealership must confirm the venue and time before you travel.</p>
    <form onSubmit={submit} onChange={() => setMessage('')}>
      <label>Preferred date<input type="date" name="date" min={tomorrow.toISOString().slice(0, 10)} required /></label>
      <label>Time in Nigeria (WAT)<select name="time"><option>Morning</option><option>Afternoon</option></select></label>
      <label>Preferred area in {car.location}<input name="area" placeholder="Town or neighbourhood" required maxLength={70} pattern=".*\S.*" /></label>
      <label>Contact preference<select name="channel">{!live && <><option>WhatsApp</option><option>Phone call</option></>}<option>Email</option></select></label>
      <button className="primary-btn" disabled={submission.busy}>{live?"Request inspection":"Save demo inspection"}</button>
      {submission.error && <p role="alert">{submission.error}</p>}
    </form>
    <div role="status">{message}</div>
    <a href="/customer?section=inspections">My inspections →</a>
  </details>
}

export function Inspections() {
  const [records, setRecords] = useState(() => readList('inspections'))
  function cancel(reference) {
    const next = records.filter(item => item.reference !== reference)
    if (writeList('inspections', next)) setRecords(next)
  }
  return <>
    <p>Demo requests in this tab · {records.length} awaiting confirmation</p>
    <ul className="internal-records">
      {records.map(item => {
        const car = vehicles.find(vehicle => vehicle.id === item.vehicle)
        return <li key={item.reference}>{item.sourcingRef && <small>From {item.sourcingRef}</small>}
          <div>
            <a href={'/vehicles/' + item.vehicle}>{car?.name} · {item.reference}</a>
            <p>{item.date} · {item.time} (WAT) · {item.area}, {car?.location} · {item.channel}</p>
          </div>
          <button className="collection-option" onClick={() => cancel(item.reference)}>Cancel request</button>
        </li>
      })}
    </ul>
  </>
}
