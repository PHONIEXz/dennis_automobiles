import { formatPrice } from '../data/vehicles'
import { stock } from '../data/catalogue'
import './listing.css'

export function Alternatives({car,request}) {
  const others=stock.filter(v=>v.id!==car.id && v.availability==='Available')
    .sort((a,b)=>Number(b.type===car.type)-Number(a.type===car.type) ||
      Math.abs(a.price-car.price)-Math.abs(b.price-car.price)).slice(0,3)
  return <section id="alternatives" className="buyer-info alternatives">
    <h2>Similar vehicles</h2>
    <p>Listings are ordered by body type, then closest asking price.</p>
    <div>{others.map(v=><a href={'/vehicles/'+v.id} key={v.id}>
      <img src={v.image} alt="" loading="lazy"/>
      <strong>{v.year} {v.name}</strong>
      <span>{!v.managed && 'Sample · '}{formatPrice(v.price)} · {v.location}</span>
    </a>)}</div>
    <a className="primary-btn" href={request}>Request a similar vehicle</a>
  </section>
}
