import { X, Check, MessageCircle } from 'lucide-react'
import { formatPrice } from '../data/vehicles'

export default function VehicleModal({ vehicle, onClose, onEnquire }) {
  if (!vehicle) return null
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="vehicle-modal" role="dialog" aria-modal="true" aria-label={`${vehicle.name} details`} onMouseDown={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close"><X /></button>
        <img className="modal-image" src={vehicle.image} alt={`${vehicle.year} ${vehicle.name}`} />
        <div className="modal-content">
          <div className="eyebrow">{vehicle.condition} · {vehicle.location}</div>
          <h2>{vehicle.name}</h2>
          <div className="modal-price">{formatPrice(vehicle.price)} <small>sample asking price</small></div>
          <p>{vehicle.description}</p>
          <div className="modal-spec-grid">
            {[['Body type', vehicle.type], ['Listed state', vehicle.location], ['Year', vehicle.year], ['Mileage', vehicle.mileage], ['Transmission', vehicle.transmission], ['Fuel', vehicle.fuel]].map(([label, value]) =>
              <div key={label}><small>{label}</small><strong>{value}</strong></div>
            )}
          </div>
          <p className="disclaimer"><Check size={15} /> Sample listing. Ask about availability, documents, viewing appointments and collection or delivery.</p>
          <button className="primary-btn full-btn" onClick={() => onEnquire(vehicle)}> <MessageCircle size={17} /> Enquire about this vehicle</button>
        </div>
      </section>
    </div>
  )
}