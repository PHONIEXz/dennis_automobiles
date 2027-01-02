import Order from './Order'
import { ArrowUpRight, Heart, Gauge, CalendarDays } from 'lucide-react'
import { formatPrice } from '../data/vehicles'

export default function VehicleCard({ vehicle, favourite, onFavourite, onView }) {
  return (
    <article className="vehicle-card">
      <div className="vehicle-image-wrap">
        <button className="open-photo" onClick={()=>onView(vehicle)} aria-label={`Open ${vehicle.year} ${vehicle.name}`}>
          <img src={vehicle.image.replace('w=1400&q=85', 'w=640&q=75')} alt={`${vehicle.year} ${vehicle.name}`} loading="lazy" />
        </button>
        {!vehicle.photo && <span className="condition-tag">{vehicle.condition} · {vehicle.managed ? vehicle.availability : 'Sample'}</span>}
        <button className={`favourite-btn ${favourite ? 'is-favourite' : ''}`} onClick={() => onFavourite(vehicle.id)} aria-pressed={favourite} aria-label={`Save ${vehicle.name}`}>
          <Heart size={18} fill={favourite ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="vehicle-card-body">
        <div className="vehicle-meta"><span>{vehicle.photo?'Sample · '+vehicle.condition:vehicle.type}</span><span className="dot" /><span>{!vehicle.photo && vehicle.town ? vehicle.town+', ' : ''}{vehicle.location}</span></div>
        <h3><button onClick={() => onView(vehicle)}>{vehicle.name}</button></h3>
        <div className="vehicle-specs">
          <span><CalendarDays size={15} /> {vehicle.year}</span>
          <span><Gauge size={15} /> {vehicle.photo ? vehicle.fuel : vehicle.mileage}</span>
        </div>
        <div className="vehicle-card-bottom">
          <div><small>{vehicle.managed?'Asking price':'Sample asking price'}</small><strong>{formatPrice(vehicle.price)}</strong></div>
          <button className="round-arrow" onClick={() => onView(vehicle)} aria-label={`View ${vehicle.name}`}><ArrowUpRight size={19} /></button>
        </div>
        {vehicle.availability==='Available' ? <Order car={vehicle} /> :
          <button className="primary-btn order-start" onClick={()=>onView(vehicle)}>View alternatives</button>}
      </div>
    </article>
  )
}