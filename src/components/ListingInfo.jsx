import { useState } from 'react'
import { ClipboardCheck, Truck, Play, Gauge } from 'lucide-react'
import { formatPrice } from '../data/vehicles'
import { stock } from '../data/catalogue'
import './listing.css'

const fees = { Lagos: 55000, Oyo: 85000, Ogun: 65000 }
const processing = 25000

export function Tour({car}) {
  const [playing,setPlaying]=useState(false)
  if (!car.tour) return null
  return <div className="tour">
    {playing ? <video controls playsInline autoPlay muted aria-label="Six illustrated views of the GLE 450" src={car.tour}/> :
      <button className="primary-btn" onClick={()=>setPlaying(true)}><Play size={16}/> Watch sample walkaround · 12s</button>}
    <p>Slideshow of the six AI illustrations. Dealership footage is pending.</p>
  </div>
}

export function Estimate({car,compact=false}) {
  const [destination,setDestination]=useState('')
  const delivery = fees[destination] || 0
  return <section className="buyer-info estimate">
    <h2><Truck/> {compact?'Last listed price':'Collection & delivery'}</h2>
    <p>Sample asking price <strong>{formatPrice(car.price)}</strong></p>
    {!compact && <>
      <label>Handover estimate
        <select value={destination} onChange={e=>setDestination(e.target.value)}>
          <option value="">Garage collection · {car.town}, {car.location}</option>
          {Object.keys(fees).map(state=><option key={state} value={state}>Home delivery · {state}</option>)}
        </select>
      </label>
      <p>Document processing <strong>{formatPrice(processing)}</strong></p>
      <p>{destination?'Delivery to '+destination:'Garage collection'} <strong>{formatPrice(delivery)}</strong></p>
      <p className="estimate-total">Estimated subtotal <strong>{formatPrice(car.price+processing+delivery)}</strong></p>
      <small>Illustrative fees only. Registration, insurance and any applicable duties require separate quotes. Confirm the garage address or final delivery fee before payment.</small>
    </>}
  </section>
}

export function Report({car}) {
  return <section className="buyer-info">
    <h2><ClipboardCheck/> Sample inspection report</h2>
    <p>Fictional records for this demo. No inspection or history has been verified.</p>
    <dl>{[['Inspection date',car.inspected],['Previous owners',car.owners],['Service history',car.service],
      ['Inspection findings',car.findings],['Known faults',car.faults]].map(([title,value])=>
        <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>
  </section>
}

export function RunningCosts({car}) {
  return <section className="buyer-info running">
    <h2><Gauge/> Engine & fuel use</h2>
    <dl>{[['Example engine',car.illustratedVariant],['Drivetrain',car.drive],['Fuel consumption',car.consumption+' L/100 km']].map(([label,value])=>
      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <a href={car.source} target="_blank" rel="noopener noreferrer">{car.mpg ? 'Edmunds · EPA combined '+car.mpg+' US mpg' : 'YallaMotor · Prado 4.0L EXR'}</a>
    <p>Reference figure for the example configuration. Traffic, maintenance and driving style affect actual consumption.</p>
  </section>
}

export function Alternatives({car,request}) {
  const others=stock.filter(v=>v.id!==car.id && v.availability==='Available')
    .sort((a,b)=>Number(b.type===car.type)-Number(a.type===car.type) ||
      Math.abs(a.price-car.price)-Math.abs(b.price-car.price)).slice(0,3)
  return <section id="alternatives" className="buyer-info alternatives">
    <h2>Similar available vehicles</h2>
    <p>Sample listings ordered by body type, then closest asking price.</p>
    <div>{others.map(v=><a href={'/vehicles/'+v.id} key={v.id}>
      <img src={v.image} alt="" loading="lazy"/>
      <strong>{v.year} {v.name}</strong>
      <span>{formatPrice(v.price)} · {v.location}</span>
    </a>)}</div>
    <a className="primary-btn" href={request}>Request a similar vehicle</a>
  </section>
}
