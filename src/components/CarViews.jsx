import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize2, ShieldQuestion, X } from 'lucide-react'
import { viewNames as angles } from '../data/vehicles'
import './views.css'

function GalleryImage({src, alt, enlarge, swipe, retry}) {
  const [state, setState] = useState('loading')
  if (state === 'failed') return <div className="gallery-failure">
    <p role="alert">Couldn’t load this view.</p>
    <button onClick={retry}>Retry image</button>
  </div>
  const image = <>
    <img src={src} alt={alt} {...swipe}
      onLoad={()=>setState('ready')} onError={()=>setState('failed')} />
    {state === 'loading' && <span role="status">Loading view…</span>}
  </>
  return enlarge ? <button className="view-main" aria-label="Enlarge vehicle view" onClick={enlarge}>
    {image}<Maximize2 size={34}/>
  </button> : <div className="gallery-full">{image}</div>
}

export default function CarViews({car}) {
  const [index,setIndex] = useState(0)
  const [attempts, setAttempts] = useState({})
  const source = i => car.views[i] + (attempts[i] ? '?retry='+attempts[i] : '')
  const retry = () => setAttempts(old=>({...old,[index]:(old[index] || 0)+1}))
  const dialog = useRef(null)
  const start = useRef(null)
  const move = delta => setIndex(i=>(i+delta+angles.length)%angles.length)
  const alt = angles[index]+' view of '+car.year+' '+car.name+(car.managed?'':' · AI illustration')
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
    <GalleryImage key={source(index)} src={source(index)} retry={retry} alt={alt} swipe={swipe} enlarge={()=>dialog.current.showModal()} />
    <div className="view-picker">{angles.map((angle,i)=>
      <button key={angle} aria-pressed={i===index} onClick={()=>setIndex(i)}>
        <img src={source(i)} loading="lazy" alt="" />{angle}
      </button>)}</div>
    <p aria-live="polite">{angles[index]} · {index+1} of {angles.length}{!car.managed && ' · AI illustration'}</p>
    {!car.managed && <div className="view-example">
      <strong>{car.year} {car.name}</strong>
      <p>Example configuration · {car.illustratedVariant}</p>
      <p>Trim, controls and engine details may differ. Ask for photos of the actual vehicle before purchase.</p>
    </div>}
    <dialog onClose={event=>event.currentTarget.parentElement.querySelector('.view-main, .gallery-failure button')?.focus()} ref={dialog} aria-label="Enlarged vehicle views">
      <button className="view-close" aria-label="Close gallery" onClick={()=>dialog.current.close()}><X/></button>
      <GalleryImage key={source(index)} src={source(index)} retry={retry} alt={alt} swipe={swipe} />
      <div className="view-controls">
        <button aria-label="Previous view" onClick={()=>move(-1)}><ChevronLeft/></button>
        <span aria-live="polite">{angles[index]}{!car.managed && ' · AI illustration'}</span>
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
