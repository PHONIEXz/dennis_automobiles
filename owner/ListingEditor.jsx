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
  ['make','Make'],['model','Model'],['year','Year'],['price','Price (₦)'],
  ['condition','Condition',['Brand New','Foreign Used','Locally Used']],
  ['location','State',['Lagos','Oyo','Ogun']],['town','Town'],
  ['type','Body type',['Sedan','SUV','Hatchback','Pickup','Van','Coupe','Bus','Wagon']],
  ['fuel','Fuel',['Petrol','Diesel','Hybrid','Electric']],
  ['transmission','Transmission',['Automatic','Manual']],['mileage','Mileage (km)'],
  ['status','Availability',['Available','Reserved','Sold']]
]
const pages=[
  ['Basics','Identify the car','Enter the make, model, model year and current location. Use the asking price in naira without commas.'],
  ['Features','Describe the vehicle','Choose the body type and drivetrain details. Mileage and extra specifications are optional.'],
  ['History','Record the checks','Add any known faults, inspection findings and ownership history. Leave unconfirmed details blank.'],
  ['Photos','Add the six views','The front photo is the cover. Choose a JPG, PNG or WebP up to 12 MB for each view. Avoid faces and personal information.'],
  ['Review','Review your listing','Check the price, photos and visibility. A draft stays private until you publish it.']
]
export default function ListingEditor({car,save,close}) {
  const [step,setStep]=useState(0)
  const [review,setReview]=useState(null)
  const dirty=useRef(false)
  const heading=useRef(null)
  const ref=useRef(null)
  const [preview,setPreview]=useState(null)
  const [hidden,setHidden]=useState(car.hidden)
  const [views,setViews]=useState(car.views)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{ref.current.showModal()},[])
  function replace(i,url) {
    dirty.current=true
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
  const count=views.filter(Boolean).length
  const last=step===pages.length-1
  function exit() {
    if (!busy && (!dirty.current || confirm('Discard the changes you have not saved?'))) close()
  }
  useEffect(()=>{
    ref.current.scrollTop=0
    heading.current?.focus({preventScroll:true})
  },[step,preview])
  function go(next) {
    setError('')
    setStep(next)
  }
  function controls(keys) {
    return <div className="listing-fields">{fields.filter(([key])=>keys.includes(key)).map(([key,title,options])=>{
      const number=['year','mileage','price'].includes(key)
      return <label key={key}>{title}
        {options ? <select name={key} defaultValue={car[key]}>
          {options.map(value=><option key={value}>{value}</option>)}
        </select> : <input name={key} defaultValue={car[key]} required={key!=='mileage'}
          type={number?'number':'text'} min={key==='year'?1900:key==='mileage'?0:1}
          max={key==='year'?new Date().getFullYear()+1:key==='mileage'?2147483647:999999999999}
          pattern={number?undefined:'.*\\S.*'} maxLength={80}/>}
      </label>
    })}</div>
  }
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const node=event.currentTarget
    const form=new FormData(node)
    const details=readDetails(form)
    const invalid=Array.from(node.elements).find(el=>el.willValidate && !el.validity.valid)
    if (invalid) {
      const panel=invalid.closest('[data-panel]')
      if (panel) go(Number(panel.dataset.panel))
      const group=invalid.closest('details')
      if (group) group.open=true
      requestAnimationFrame(()=>invalid.reportValidity())
      return
    }
    const issue=detailError(details)
    if (issue) {
      go(2)
      node.elements.namedItem(issue.includes('inspection')?'detail-inspected':'detail-reviewed').closest('details').open=true
      return setError(issue)
    }
    const data=Object.fromEntries(form)
    const item={...car,...data,details,views,hidden,featured:form.has('featured'),groups:form.getAll('groups'),
      name:data.make+' '+data.model,year:Number(data.year),price:Number(data.price),mileage:data.mileage===''?null:Number(data.mileage)}
    const action=event.nativeEvent.submitter?.value
    if (!last) {
      if (step===3) setReview(item)
      return go(step+1)
    }
    if (action==='preview') return setPreview({...item,managed:true})
    if (action!=='save') return
    if (!hidden && count!==6) {
      go(3)
      return setError('Add all six photos to publish, or choose Save draft on the review page.')
    }
    if (hidden && !car.hidden && !confirm('Saving as a draft will remove this listing from the website. Continue?')) return
    setError('')
    setBusy(true)
    try {await save(item)}
    catch(e) {setError(e.message)}
    finally {setBusy(false)}
  }
  return <dialog className="listing-editor wizard" ref={ref} aria-labelledby={preview?'preview-title':'editor-title'}
    onCancel={e=>{e.preventDefault();if(preview)setPreview(null);else exit()}}>
    {preview && <section className="shop owner-preview">
      <button type="button" onClick={()=>setPreview(null)}>Back to review</button>
      <h2 id="preview-title">{preview.year} {preview.name}</h2>
      <p>{preview.condition} · {preview.town}, {preview.location}</p>
      <h3>{formatPrice(preview.price)}</h3>
      <CarViews car={preview}/>
      <p>{preview.description}</p>
      <VehicleDetails details={preview.details}/>
    </section>}
    <form hidden={!!preview} noValidate onSubmit={submit} onChange={()=>{dirty.current=true;setError('')}}>
      <header><strong>{car.id || car.replaceSample?'Edit vehicle':'Add vehicle'}</strong><span>Step {step+1} of {pages.length}</span></header>
      <ol>{pages.map(([name],index)=><li key={name} aria-current={index===step?'step':undefined} data-done={index<step}>{name}</li>)}</ol>
      <h2 id="editor-title" ref={heading} tabIndex={-1}>{pages[step][1]}</h2>
      <p>{pages[step][2]}</p>
      {car.replaceSample && (step===0 || last) && <p>Check the example details and enter the actual town and mileage. Saving a draft keeps the original visible. Publishing with six new photos moves the original to Removed and enables orders on available stock.</p>}
      <div hidden={step!==0} data-panel="0">
        {controls(['make','model','year','price','location','town','condition'])}
      </div>
      <div hidden={step!==1} data-panel="1">
        {controls(['type','fuel','transmission','mileage'])}
        <label>Listing description<textarea rows={3} name="description" defaultValue={car.description} maxLength={1500}/></label>
        <ListingDetails details={car.details} specs/>
      </div>
      <div hidden={step!==2} data-panel="2"><ListingDetails details={car.details}/></div>
      <div hidden={step!==3} data-panel="3">
        <h3>{count} of 6 photos</h3>
        <div className="photo-fields">{viewNames.map((angle,i)=><div key={angle}>
          {views[i] && <img alt={angle} src={views[i]}/>}
          <label>{angle}<input type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={e=>upload(e.target,i)}/></label>
          {views[i] && <button type="button" disabled={busy} onClick={()=>replace(i,'')}>Remove {angle.toLowerCase()}</button>}
        </div>)}</div>
      </div>
      <div hidden={!last} data-panel="4">
        {review && <div className="listing-summary">
          {views[0] && <img src={views[0]} alt="Cover"/>}
          <div><strong>{review.year} {review.name}</strong><p>{formatPrice(review.price)} · {review.town}, {review.location}</p>
          <p>{review.condition} · {review.fuel} · {review.transmission}</p></div>
        </div>}
        {count===6 ? <button value="preview" disabled={busy}>Preview all six views</button> :
          <p>{count} of 6 photos. Save a draft now or go back to complete the gallery.</p>}
        {controls(['status'])}
        <p>Available cars can receive orders. Reserved and sold cars stay visible without ordering.</p>
        <fieldset><legend>Collections</legend>
          <p>Choose the catalogue groups where buyers can find this vehicle.</p>
          {['Recent arrivals','First cars','Family cars','Executive','Luxury','Fuel-efficient'].map(g=>
            <label key={g}><input type="checkbox" name="groups" defaultChecked={car.groups.includes(g)} value={g}/>{g}</label>)}
        </fieldset>
        <label className="feature-choice"><input type="checkbox" name="featured" defaultChecked={car.featured}/>Featured</label>
        <p>Give an available vehicle priority on the homepage.</p>
        <label>Visibility<select value={hidden?'draft':'publish'} onChange={e=>setHidden(e.target.value==='draft')}>
          <option value="draft">Private draft</option>
          <option value="publish">Publish on customer website</option>
        </select></label>
      </div>
      <footer>
        {error && <p role="alert">{error}</p>}
        <button type="button" disabled={busy} onClick={exit}>Cancel</button>
        {step>0 && <button type="button" disabled={busy} onClick={()=>go(step-1)}>Back</button>}
        <button className="save-listing" disabled={busy} value={last?'save':'next'}>{busy?'Working…':!last?'Next':hidden?'Save draft':car.hidden?'Publish vehicle':'Save changes'}</button>
      </footer>
    </form>
  </dialog>
}
