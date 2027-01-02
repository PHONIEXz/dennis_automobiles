import {useState} from 'react'
import {formatPrice,viewNames} from '../src/data/vehicles'

import {photos} from '../src/data/photos'

const covers=import.meta.glob('../public/featured/*.jpg',{eager:true,query:'?url',import:'default'})
const images=import.meta.glob('../public/cars/*.webp',{eager:true,query:'?url',import:'default'})

export default function ReferenceCard({car,hidden,busy,manage,edit}) {
  const [angle,select]=useState(0)
  const name=car.year+' '+car.name
  const cover=photos[car.id]
  const photo=view=>'../public/cars/'+car.id+'-'+view.toLowerCase()+'.webp'
  return <article className="reference">
    <img className="stock-photo" loading="lazy" src={cover?covers['../public/featured/'+cover.file]:images[photo(viewNames[angle])]} alt={name+' · '+viewNames[angle]}/>
    {!cover && <div className="angles" role="group" aria-label={'Views of '+name}>
      {viewNames.map((view,index)=><button key={view} type="button" aria-label={view} title={view} aria-pressed={index===angle} onClick={()=>select(index)}>
        <img loading="lazy" src={images[photo(view)]} alt=""/>
      </button>)}
    </div>}
    {cover && <small><a href={cover.source}>{cover.author}</a> · <a href={'https://creativecommons.org/licenses/by-sa/'+cover.license+'/'}>CC BY-SA {cover.license}</a></small>}
    <h3>{name}</h3>
    <strong>{formatPrice(car.price)}</strong>
    <p>{car.location} · {car.condition} · {car.mileage}</p>
    <p>{car.type} · {car.transmission} · {car.fuel}</p>
    <small>{hidden?'Removed from website':'Shown on website'} · {cover?'Reference photo':'Illustration only'}</small>
    <div className="owner-shortcuts">
      {!hidden && <button disabled={busy} onClick={()=>edit(car)}>Edit vehicle</button>}
      <button disabled={busy} onClick={()=>manage(car.id,!hidden)}>{hidden?'Restore':'Remove'}</button>
    </div>
  </article>
}
