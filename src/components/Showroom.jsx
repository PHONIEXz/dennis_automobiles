import { useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin, Headset, SlidersHorizontal } from 'lucide-react'

const scenes = [
  ['/garage.jpg','Chevrolet Camaro'],
  ['/showroom.webp','Mercedes-AMG GT'],
  ['/porsche.jpg','Porsche Panamera']
]

export default function Showroom() {
  const [index,setIndex]=useState(0)
  const [image,name]=scenes[index]
  const move=delta=>setIndex(i=>(i+delta+scenes.length)%scenes.length)
  return <>
    <section className="showroom" id="home">
      <div className="showroom-image" data-scene={index}>
        <img src={image} alt={name} fetchPriority="high"/>
      </div>
      <div className="showroom-copy">
        <div className="eyebrow">Lagos · Oyo · Ogun</div>
        <h1>Good cars.<br/><em>Clear choices.</em></h1>
        <p>Explore new and used vehicles across three states. Find the right fit for your budget and your daily drive.</p>
        <div className="hero-actions">
          <a className="primary-btn" href="#inventory">Explore vehicles <ArrowUpRight size={19}/></a>
          <a className="text-link" href="#process">How it works <ArrowRight size={17}/></a>
        </div>
      </div>
      <div className="scene-controls" role="group" aria-label="Showroom photos">
        <span aria-live="polite">0{index+1} / 03 &nbsp; {name}</span>
        <button aria-label="Previous photo" onClick={()=>move(-1)}><ArrowLeft size={19}/></button>
        <button aria-label="Next photo" onClick={()=>move(1)}><ArrowRight size={19}/></button>
      </div>
    </section>
    <nav className="quick-links" aria-label="Buying shortcuts">
      <a href="#inventory"><SlidersHorizontal/><span>Explore cars<small>Find your preferred model</small></span></a>
      <a href="#buyer-guide"><MapPin/><span>Collection &amp; delivery<small>Plan your handover</small></span></a>
      <a href="/login?next=/request-vehicle"><Headset/><span>Request a car<small>Tell us what to look for</small></span></a>
    </nav>
  </>
}
