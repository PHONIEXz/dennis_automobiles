import ListingDetails,{readDetails} from './ListingDetails'
import {detailError} from '../backend/src/listing-fields'
import VehicleDetails from '../src/components/VehicleDetails'
import { useEffect, useRef, useState } from 'react'
import { viewNames } from '../src/data/vehicles'
import CarViews from '../src/components/CarViews'
import { formatPrice } from '../src/data/vehicles'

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
export default function ListingEditor({car,lock,save,close,storageError,managed=false}) {
  const ref=useRef(null)
  const [preview,setPreview]=useState(null)
  const [hidden,setHidden]=useState(car.hidden)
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
      // Leave room for six base64 views and metadata in one Vercel request.
      for (const quality of [0.8,0.7,0.55,0.4]) {
        const data=canvas.toDataURL('image/webp',quality)
        if (data.startsWith('data:image/webp;') && data.length<=680000) return replace(i,data)
      }
      setError('Choose a smaller photo or use a browser with WebP support.')
    } catch {setError('Choose a valid JPG, PNG or WebP up to 12 MB.')}
    finally {setBusy(false)}
  }
  async function submit(event) {
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    const details=managed?readDetails(form):undefined
    const item={...car,...Object.fromEntries(form),views,featured:form.has('featured'),hidden:form.has('hidden'),groups:form.getAll('groups')}
    item.year=Number(item.year)
    item.price=Number(item.price)
    item.name=item.name.trim()
    if(managed) {
      item.details=details
      setError('')
      if (detailError(details)) return setError(detailError(details))
      if (!item.hidden && views.some(v=>!v)) return setError('Add all six photos or keep the listing hidden.')
      if (event.nativeEvent.submitter?.value==='preview') {
        setPreview({...item,managed:true,name:item.make+' '+item.model})
        ref.current.scrollTop=0
        return
      }
      setBusy(true)
      try { await save({...item,mileage:item.mileage===''?null:Number(item.mileage)}) }
      catch(e) { setError(e.message) }
      finally { setBusy(false) }
      return
    }
    if(!item.name) return setError('Enter a make and model.')
    if(!item.hidden && !views.some(Boolean)) return setError('Add a photo or keep this vehicle hidden as a draft.')
    save(item)
  }
  return <dialog className="listing-editor" ref={ref} aria-labelledby={preview?'preview-title':'editor-title'} onCancel={e=>busy?e.preventDefault():close()}>
    {preview && <section className="shop owner-preview">
      <h2 id="preview-title">{preview.year} {preview.name}</h2>
      <p>{preview.condition} · {preview.town}, {preview.location}</p>
      <h3>{formatPrice(preview.price)}</h3>
      <CarViews car={preview}/>
      <p>{preview.description}</p>
      <VehicleDetails details={preview.details}/>
      <button type="button" onClick={()=>setPreview(null)}>Back to editor</button>
    </section>}
    <form hidden={!!preview} onSubmit={submit}>
      <h2 id="editor-title">{car.id?'Edit vehicle':'Add vehicle'}</h2>
      <p>{managed?'Check each view for personal details. Clear Keep hidden to publish all six views. Featured gives available vehicles priority on the homepage.':'Demo only · Use sample photos without personal details.'}</p>
      <div className="listing-fields">{(managed?[['make','Make'],['model','Model'],...fields.slice(1)]:fields).map(([key,title,options])=>
        <label key={key}>{title}
          {options ? <select name={key} defaultValue={key==='status' && lock ? undefined:car[key]} disabled={key==='status' && !!lock}>
            {key==='status' && lock ? <option>{lock}</option> : options.map(v=><option key={v}>{v}</option>)}
          </select> : <input name={key} defaultValue={car[key]} required={['name','price','year','make','model','town'].includes(key)}
            type={['price','year'].includes(key) || (managed && key==='mileage')?'number':'text'} min={key==='year'?1900:key==='mileage'?0:1}
            max={key==='year'?new Date().getFullYear()+1:999999999999} maxLength={80}/>}
        </label>)}</div>
      <label>Listing description<textarea rows={3} name="description" defaultValue={car.description} maxLength={1500}/></label>
      {managed && <ListingDetails details={car.details}/>}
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
        <label><input type="checkbox" name="hidden" checked={hidden} onChange={e=>setHidden(e.target.checked)}/>Keep hidden</label>
      </fieldset>
      <footer>{storageError && <p role="alert">Storage unavailable. Reduce photos and retry.</p>}{error && <p role="alert">{error}</p>}<button type="button" disabled={busy} onClick={close}>Cancel</button>
        {managed && views.every(Boolean) && <button disabled={busy} value="preview">Preview</button>}
        <button className="save-listing" disabled={busy}>{busy?'Working…':!managed?'Save vehicle':hidden?'Save draft':car.hidden?'Publish vehicle':'Save changes'}</button></footer>
    </form>
  </dialog>
}
