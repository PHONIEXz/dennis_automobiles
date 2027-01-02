import {useState} from 'react'
import {formatPrice,viewNames} from '../src/data/vehicles'

const images=import.meta.glob('../public/cars/*.webp',{eager:true,query:'?url',import:'default'})

export default function ReferenceCard({car,hidden,busy,manage}) {
  const [angle,select]=useState(0)
  const name=car.year+' '+car.name
  const photo=view=>'../public/cars/'+car.id+'-'+view.toLowerCase()+'.webp'
  return <article className="reference">
    <img className="stock-photo" loading="lazy" src={images[photo(viewNames[angle])]} alt={name+' · '+viewNames[angle]}/>
    <div className="angles" role="group" aria-label={'Views of '+name}>
      {viewNames.map((view,index)=><button key={view} type="button" aria-label={view} title={view} aria-pressed={index===angle} onClick={()=>select(index)}>
        <img loading="lazy" src={images[photo(view)]} alt=""/>
      </button>)}
    </div>
    <h3>{name}</h3>
    <strong>{formatPrice(car.price)}</strong>
    <p>{car.location} · {car.condition} · {car.mileage}</p>
    <p>{car.type} · {car.transmission} · {car.fuel}</p>
    <small>{hidden?'Removed from website':'Shown on website'} · Illustration only</small>
    <div className="owner-shortcuts">
      <button disabled={busy} onClick={()=>manage(car.id,!hidden)}>{hidden?'Restore':'Remove'}</button>
    </div>
  </article>
}
