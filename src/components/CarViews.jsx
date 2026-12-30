import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize2, ShieldQuestion, X } from 'lucide-react'
import { viewNames as angles } from '../data/vehicles'
import './views.css'

export default function CarViews({car}) {
  const [index,setIndex] = useState(0)
  const dialog = useRef(null)
  const start = useRef(null)
  const move = delta => setIndex(i=>(i+delta+angles.length)%angles.length)
  const alt = angles[index]+' view of '+car.year+' '+car.name+' · AI illustration'
  function keys(event) {
    if (event.key==='ArrowLeft') move(-1)
    if (event.key==='ArrowRight') move(1)
  }
  const swipe = {
    onTouchStart:e=>{start.current=e.touches.length===1 ? e.touches[0] : null},
    onTouchEnd:e=>{
      if (!start.current) return
      const dx=e.changedTouches[0].clientX-start.current.clientX
      const dy=e.changedTouches[0].clientY-start.current.clientY
      if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)) move(dx<0?1:-1)
      start.current=null
    }
  }
  return <section className="car-views" aria-label="Vehicle views" onKeyDown={keys}>
    <button className="view-main" aria-label="Enlarge vehicle view" onClick={()=>dialog.current.showModal()} {...swipe}>
      <img src={car.views[index]} alt={alt}/><Maximize2 size={34}/>
    </button>
    <div className="view-picker">{angles.map((angle,i)=>
      <button key={angle} aria-pressed={i===index} onClick={()=>setIndex(i)}>
        <img src={car.views[i]} loading="lazy" alt="" />{angle}
      </button>)}</div>
    <p aria-live="polite">{angles[index]} · {index+1} of {angles.length} · AI illustration</p>
    <div className="view-example">
      <strong>{car.year} {car.name}</strong>
      <p>Example configuration · {car.illustratedVariant}</p>
      <p>Trim, controls and engine details may differ. Ask for photos of the actual vehicle before purchase.</p>
    </div>
    <dialog ref={dialog} aria-label="Enlarged vehicle views">
      <button className="view-close" aria-label="Close gallery" onClick={()=>dialog.current.close()}><X/></button>
      <img src={car.views[index]} alt={alt} {...swipe}/>
      <div className="view-controls">
        <button aria-label="Previous view" onClick={()=>move(-1)}><ChevronLeft/></button>
        <span aria-live="polite">{angles[index]} · AI illustration</span>
        <button aria-label="Next view" onClick={()=>move(1)}><ChevronRight/></button>
      </div>
    </dialog>
  </section>
}

export function VehicleChecks({car}) {
  return <section className="shop-panel verification">
    <h2><ShieldQuestion/> Vehicle authenticity</h2>
    <p>Sample listing DA-{String(car.id).padStart(3,'0')} · Unverified. Request dated photos of the actual vehicle and check the following before paying.</p>
    <details><summary>VIN and ownership · Unverified</summary>
      <p>Match the chassis number on the vehicle to the registration and proof of ownership. Confirm the seller’s authority to transfer it.</p></details>
    <details><summary>Registration and customs · Unverified</summary>
      <p>Ask for original registration or purchase records and, for imports, customs clearance and duty documents. Verify them with the issuing authorities.</p></details>
    <details><summary>Parts and condition · Inspection pending</summary>
      <p>Request a cold start, engine bay and dashboard photos, service records and repair invoices. Have an independent mechanic check part numbers, mileage, accident repairs and known faults.</p></details>
  </section>
}
