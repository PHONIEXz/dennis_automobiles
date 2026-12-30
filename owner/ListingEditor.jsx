import { useEffect, useRef, useState } from 'react'
import { viewNames } from '../src/data/vehicles'
import { stock } from '../src/data/catalogue'

const assets = import.meta.glob('../public/cars/*.webp', { eager:true, import:'default' })
export const samples = stock.map(car=>({...car,views:car.views.map(path=>assets['../public'+path]),status:'Available'}))
export const blank = () => ({
  name:'',year:'',price:'',location:'Lagos',town:'',type:'Sedan',fuel:'Petrol',
  transmission:'Automatic',condition:'Locally Used',mileage:'',description:'',
  groups:[],views:viewNames.map(()=>''),status:'Available',hidden:true
})
const fields = [
  ['name','Make and model'],['year','Year'],['price','Price (₦)'],
  ['condition','Condition',['Brand New','Foreign Used','Locally Used']],
  ['location','State',['Lagos','Oyo','Ogun']],['town','Town'],
  ['type','Body type',['Sedan','SUV','Hatchback','Pickup','Van','Coupe','Bus','Wagon']],
  ['fuel','Fuel',['Petrol','Diesel','Hybrid','Electric']],
  ['transmission','Transmission',['Automatic','Manual']],['mileage','Mileage (km)'],
  ['status','Availability',['Available','Reserved','Sold']]
]
export default function ListingEditor({car,lock,save,close,storageError}) {
  const ref=useRef(null)
  const [views,setViews]=useState(car.views)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{ref.current.showModal()},[])
  function replace(i,url) {
    setViews(old=>old.map((src,j)=>j===i?url:src))
  }
  async function upload(input,i) {
    const file=input.files[0]
    if(!file) return
    input.value=''
    setBusy(true)
    setError('')
    try {
      if(!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>12000000) throw Error()
      const bitmap=await createImageBitmap(file)
      const canvas=document.createElement('canvas')
      const scale=Math.min(1,800/Math.max(bitmap.width,bitmap.height))
      canvas.width=Math.max(1,Math.round(bitmap.width*scale))
      canvas.height=Math.max(1,Math.round(bitmap.height*scale))
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
      bitmap.close()
      replace(i,canvas.toDataURL('image/webp',0.8))
    } catch {setError('Choose a valid JPG, PNG or WebP up to 12 MB.')}
    finally {setBusy(false)}
  }
  function submit(event) {
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    const item={...car,...Object.fromEntries(form),views,featured:form.has('featured'),hidden:form.has('hidden'),groups:form.getAll('groups')}
    item.year=Number(item.year)
    item.price=Number(item.price)
    item.name=item.name.trim()
    if(!item.name) return setError('Enter a make and model.')
    if(!item.hidden && !views.some(Boolean)) return setError('Add a photo or keep this vehicle hidden as a draft.')
    save(item)
  }
  return <dialog className="listing-editor" ref={ref} aria-labelledby="editor-title" onCancel={close}>
    <form onSubmit={submit}>
      <h2 id="editor-title">{car.id?'Edit vehicle':'Add vehicle'}</h2>
      <p>Demo only · Use sample photos without personal details.</p>
      <div className="listing-fields">{fields.map(([key,title,options])=>
        <label key={key}>{title}
          {options ? <select name={key} defaultValue={key==='status' && lock ? undefined:car[key]} disabled={key==='status' && !!lock}>
            {key==='status' && lock ? <option>{lock}</option> : options.map(v=><option key={v}>{v}</option>)}
          </select> : <input name={key} defaultValue={car[key]} required={['name','price','year'].includes(key)}
            type={['price','year'].includes(key)?'number':'text'} min={key==='year'?1900:1}
            max={key==='year'?new Date().getFullYear()+1:999999999999} maxLength={80}/>}
        </label>)}</div>
      <label>Listing description<textarea rows={3} name="description" defaultValue={car.description} maxLength={1500}/></label>
      <fieldset><legend>Collections</legend>{['Recent arrivals','First cars','Family cars','Executive','Luxury','Fuel-efficient'].map(g=>
        <label key={g}><input type="checkbox" name="groups" defaultChecked={car.groups.includes(g)} value={g}/>{g}</label>)}</fieldset>
      <h3>Photos · {views.filter(Boolean).length} of {views.length}</h3>
      <div className="photo-fields">{viewNames.map((angle,i)=><div key={angle}>
        {views[i] && <img alt={angle} src={views[i]}/>}
        <label>{angle}<input type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={e=>upload(e.target,i)}/></label>
        {views[i] && <button type="button" disabled={busy} onClick={()=>replace(i,'')}>Remove {angle.toLowerCase()}</button>}
      </div>)}</div>
      <fieldset>
        <label><input type="checkbox" name="featured" defaultChecked={car.featured}/>Featured</label>
        <label><input type="checkbox" name="hidden" defaultChecked={car.hidden}/>Keep hidden</label>
      </fieldset>
      <footer>{storageError && <p role="alert">Storage unavailable. Reduce photos and retry.</p>}{error && <p role="alert">{error}</p>}<button type="button" onClick={close}>Cancel</button>
        <button className="save-listing" disabled={busy}>Save vehicle</button></footer>
    </form>
  </dialog>
}
