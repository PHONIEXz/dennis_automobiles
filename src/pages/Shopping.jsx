import VehicleDetails from '../components/VehicleDetails'
import SalesQueue from '../SalesQueue'
import { live } from '../inventory'
import { customerApi, useSubmission } from '../workflows'
import { requests, storeRequest } from '../data/sourcing'
import { Alternatives, Estimate, Report, RunningCosts, Tour } from '../components/ListingInfo'
import ShopNav from '../components/ShopNav'
import CarViews, { VehicleChecks } from '../components/CarViews'
import { stock, unique, years, collections, matches } from '../data/catalogue'
import Filters from '../components/Filters'
import { Orders } from '../components/Order'
import Order from '../components/Order'
import { Comparison, Recent, Inspection, useRecent } from './BuyerTools'
import { useState, useEffect, useLayoutEffect } from 'react'
import { ArrowUpRight, ArrowDown } from 'lucide-react'
import { vehicles, formatPrice } from '../data/vehicles'
import { useSavedVehicles } from '../data/savedVehicles'
import VehicleCard from '../components/VehicleCard'
import EnquiryModal from '../components/EnquiryModal'
import './shopping.css'

const states = ['Lagos', 'Oyo', 'Ogun']
const conditions = ['Brand New', 'Foreign Used', 'Locally Used']
const budgets = [10, 20, 40, 50, 100, 150].map(n => n * 1000000)
const makes = unique(stock.map(car=>car.make))
const params = new URLSearchParams(location.search)
const fields = ['q', 'make', 'state', 'budget', 'condition', 'type', 'from', 'to', 'sort', 'town', 'model', 'fuel', 'transmission', 'collection', 'availability']
const initial = Object.fromEntries(fields.map(key => [key, params.get(key) || '']))
if (params.get('year')) initial.from = initial.to = params.get('year')
const query = filters => new URLSearchParams(Object.entries(filters).filter(([, value]) => value)).toString()

function Shell({ children, catalogue = false }) {
  return <div className={catalogue ? 'shop catalogue-page' : 'shop'}>
    <ShopNav />
    <main>{children}</main>
  </div>
}

function Choices({ title, label, value, options, change }) {
  return <label>{title}<select aria-label={label} value={value} onChange={e => change(e.target.value)}>
    <option value="">{label}</option>
    {options.map(item => <option key={item} value={item}>{typeof item === 'number' && item > 10000 ? 'Up to ' + formatPrice(item) : item}</option>)}
  </select></label>
}

export function OrderPage() {
  if (live) return <Shell><section className="shop-panel customer-space"><h1>My orders</h1><SalesQueue kind="orders"/></section></Shell>
  return <Shell>
    <section className="shop-panel">
      <h1>My orders</h1>
      <p>Demo orders saved in this tab</p>
      <Orders />
      <a href="/catalogue">Browse vehicles →</a>
    </section>
  </Shell>
}

export function ComparePage() {
  return <Shell><Comparison /></Shell>
}

export function Catalogue() {
  const [filters, setFilters] = useState(initial)
  const [saved, toggle] = useSavedVehicles()
  const suffix = query(filters)
  function update(next) {
    setFilters(next)
    history.replaceState(null, '', '/catalogue?' + query(next))
  }
  useLayoutEffect(() => {
    const y = history.state?.catalogueY ?? params.get('returnY')
    if (y != null && Number.isFinite(+y)) {
      history.replaceState({catalogueY:+y}, '', '/catalogue' + (suffix ? '?' + suffix : ''))
      window.scrollTo({top:+y,behavior:'instant'})
    }
  }, [])
  function view(car) {
    const y = Math.round(window.scrollY)
    history.replaceState({catalogueY:y}, '')
    const search = new URLSearchParams(suffix)
    search.set('returnY',y)
    location.assign('/vehicles/' + car.id + '?' + search)
  }
  const change = key => value => {
    const next = {...filters,[key]:value}
    if (key==='make') next.model=''
    if (key==='state') next.town=''
    if (next.from && next.to && +next.from>+next.to) next[key==='from'?'to':'from']=''
    update(next)
  }
  const base = stock.filter(car=>matches(car,filters))
  const availableBase = base.filter(car=>car.availability==="Available")
  const selected = collections.find(group=>group.name===filters.collection)
  const results = selected ? availableBase.filter(selected.includes) : base
  const towns = unique(stock.filter(car=>!filters.state || car.location===filters.state).map(car=>car.town))
  const models = unique(stock.filter(car=>!filters.make || car.make===filters.make).map(car=>car.model))
  const choices = [
    ['make','Make','All makes',makes],
    ['model','Model','All models',models],
    ['state','State','All states',states],
    ['town','Town or area','All towns',towns],
    ['from','From year','Earliest',years],
    ['to','To year','Latest',[...years].reverse()],
    ['budget','Maximum price','Any budget',budgets],
    ['condition','Condition','Any condition',conditions],
    ['type','Body type','Body type',unique(stock.map(car=>car.type))],
    ['fuel','Fuel','Any fuel',unique([...stock.map(car=>car.fuel),'Diesel','Hybrid','Electric'])],
    ['transmission','Transmission','Any transmission',unique([...stock.map(car=>car.transmission),'Manual'])],
    ['availability','Availability','All statuses',['Available','Reserved','Sold']],
    ['sort','Sort by','Featured',['Lowest price','Highest price','Newest model']]
  ]
  if (filters.sort === 'Lowest price') results.sort((a, b) => a.price - b.price)
  if (filters.sort === 'Highest price') results.sort((a, b) => b.price - a.price)
  if (filters.sort === 'Newest model') results.sort((a, b) => b.year - a.year)
  const requestLink = '/request-vehicle?' + suffix
  return <Shell catalogue>
    <div className="shop-intro">
      <div><p>Lagos · Oyo · Ogun · AI illustrations</p><h1>Vehicle catalogue</h1></div>
      <a className="light-btn" href={requestLink}>Request a Vehicle <ArrowUpRight size={17} /></a>
    </div>
    <div className="shop-row">
      <a href="/compare">Compare vehicles <ArrowUpRight size={16} /></a>
      <a href="#recent">Recently viewed <ArrowDown size={16} /></a>
    </div>
    <Filters initiallyOpen={params.get("browse")==="1"} resultCount={results.length} value={filters.q} onSearch={change('q')}
      count={fields.filter(key => key !== 'q' && filters[key]).length}
      reset={() => update({ ...Object.fromEntries(fields.map(key => [key, ''])), q: filters.q })}>
      <fieldset className="catalogue-groups">
        <legend>Browse collections</legend>
        <button aria-pressed={!selected} onClick={()=>change('collection')('')}>All cars <b>{base.length}</b></button>
        {collections.map(group=><button key={group.name} aria-pressed={selected===group}
          onClick={()=>change('collection')(selected===group?'':group.name)}>
          {group.name} <b>{availableBase.filter(group.includes).length}</b>
        </button>)}
        <p>Collections count available cars only. All cars includes reserved and sold listings. Confirm fuel economy and availability with the dealership.</p>
      </fieldset>
      {choices.map(([key,title,label,options])=>
        <Choices key={key} title={title} label={label} options={options} value={filters[key]} change={change(key)} />)}
    </Filters>
    <div className="shop-row"><span role="status">{selected && selected.name + " · "}{results.length} {results.length === 1 ? 'listing' : 'listings'}</span>
      <button onClick={() => update(Object.fromEntries(fields.map(key => [key, ''])))}>Clear filters</button>
    </div>
    <div className="vehicle-grid">{results.map(car =>
      <VehicleCard key={car.id} vehicle={car} favourite={saved.includes(car.id)} onFavourite={toggle}
        onView={() => view(car)} />
    )}</div>
    <div className="shop-panel">
      <h2>{results.length ? 'Looking for something else?' : 'No vehicles match your search'}</h2>
      <p>Tell us your model, budget and location. Your filters will carry over.</p>
      <a className="primary-btn" href={requestLink}>Request a Vehicle <ArrowUpRight size={16} /></a>
    </div>
    <section className="shop-panel" id="recent"><h2>Recently viewed</h2><Recent /></section>
  </Shell>
}

export function Listing() {
  const car = stock.find(item => String(item.id) === location.pathname.split('/')[2])
  const [saved, toggle] = useSavedVehicles()
  useRecent(car)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (car) document.title = car.year + ' ' + car.name + ' | Dennis Automobiles'
    if (live && car?.managed) customerApi('listing-view','POST',{vehicleId:car.id}).catch(()=>{})
  }, [car])
  if (!car) return <Shell><h1>Listing unavailable</h1><a href="/catalogue">Browse vehicles</a> · <a href="/request-vehicle">Request a Vehicle</a></Shell>
  const available = car.availability==='Available'
  const share = [car.availability, car.year, car.name, car.location, formatPrice(car.price), location.origin + '/vehicles/' + car.id].join(' · ')
  const preferences = { q: car.name, year: car.year, state: car.location, condition: car.condition, type: car.type }
  return <Shell>
    <a href={'/catalogue?' + query({...initial, returnY:params.get('returnY')})}>← Back to catalogue</a>
    <article className="shop-detail">
      <div>
        <CarViews car={car} />
        {!car.managed && <Tour car={car} />}
        {!car.managed && <RunningCosts car={car} />}
      </div>
      <div>
        <span className="availability" data-state={car.availability}>{car.availability}{!car.managed && ' · Sample'}</span>
        <p>{car.town} · {car.location} State · {car.condition}</p>
        <h1>{car.year} {car.name}</h1>
        <strong className="shop-price">{formatPrice(car.price)}</strong>
        <p>{car.description}</p>
        <dl>{[['Body', car.type], ['Mileage', car.mileage], ['Fuel', car.fuel], ['Transmission', car.transmission]].map(([key, value]) =>
          <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        {available ? <Order car={car} /> : <div className="listing-unavailable">
          <p>{car.availability==='Sold'?'This vehicle has been sold.':'This vehicle is on hold.'} Orders, reservations and inspections are closed.</p>
          <a className="primary-btn" href="#alternatives">See available alternatives</a>
        </div>}
        <button className="text-link" onClick={() => setOpen(true)}>Enquire about this vehicle</button>
        <div className="shop-row">
          <button aria-pressed={saved.includes(car.id)} onClick={() => toggle(car.id)}>{saved.includes(car.id) ? 'Remove from saved' : 'Save vehicle'}</button>
          <a href={'/compare?ids=' + car.id}>Compare vehicle</a>
          <a href={'https://wa.me/?text=' + encodeURIComponent(share)}>Share on WhatsApp ↗</a>
        </div>
        {available && <Inspection car={car} />}
      </div>
    </article>
    {car.managed ? <VehicleDetails details={car.details}/> : <><div className="report-grid">
      <Report car={car} />
      <Estimate car={car} compact={!available} />
    </div>
    <VehicleChecks car={car} /></>}
    <Alternatives car={car} request={'/request-vehicle?' + query(preferences)} />
    <EnquiryModal open={open} onClose={() => setOpen(false)} vehicle={car} />
  </Shell>
}

export function VehicleRequest() {
  const submission = useSubmission('vehicle-requests')
  const [draft, setDraft] = useState(null)
  const [receipt, setReceipt] = useState('')
  const [error, setError] = useState('')
  const limit = collections.find(group=>group.name===initial.collection)?.limit
  const budget = limit ? Math.min(limit-1, Number(initial.budget)||Infinity) : initial.budget
  const year = initial.from && initial.from===initial.to ? initial.from :
    initial.from && initial.to ? initial.from+'–'+initial.to : initial.from ? 'From '+initial.from : initial.to ? 'Up to '+initial.to : ''
  const model = [initial.make, initial.model, initial.q, initial.type].filter(Boolean).join(' ')
  const refine = params.get('refine')
  const [previous] = useState(() => {
    try { return refine && requests().find(row=>row.reference===refine && row.status!=='Closed') }
    catch { return null }
  })
  const [reference] = useState(()=>previous?.reference || 'DA-' + crypto.randomUUID().slice(0,8).toUpperCase())
  const [simulate, setSimulate] = useState(false)
  if (refine && !previous) return <Shell>Request unavailable. <a href="/customer?section=requests">View my requests</a></Shell>
  function save() {
    try {
      if (live) {
        const {year,budget,condition,state,town,...rest} = draft
        return submission.send({...rest,consent:true,preferredYears:year.trim() || null,
          budgetNaira:budget,town:town.trim() || null,state:state.toUpperCase(),
          condition:condition==='Flexible'?null:condition.toUpperCase().replace(' ','_')},row=>setReceipt(row.id))
      }
      const { contact, ...preferences } = draft
      storeRequest({ ...preferences, reference, status:'Received', consent:true })
      if (simulate) {
        setSimulate(false)
        return setError('Demo connection interrupted after saving. Retry with the same reference to confirm.')
      }
      setReceipt(reference)
      setDraft(null)
    } catch {
      setError('Browser storage is unavailable. Enable site storage and try again.')
    }
  }
  return <Shell>
    <a href={'/catalogue?' + query(initial)}>← Catalogue</a>
    <section className="shop-panel request">
      <h1>{previous ? 'Refine request · '+reference : 'Request a Vehicle'}</h1>
      {receipt ? <div role="status">
        {live ? <h2>Request received</h2> : <><h2>Demo request saved · {receipt}</h2>
        <p>Only this browser tab has the request. Contact details were excluded. The dealership has not received it. Open your requests to simulate follow-up, review possible matches and book an inspection.</p></>}
        <a href="/customer?section=requests">Track my requests →</a>
      </div> : <>
        {!live && <p>Preview a sourcing request for a car you want. Use sample contact details. This demo saves preferences in this tab only.</p>}
        <form hidden={Boolean(draft)} onSubmit={event => {
          event.preventDefault()
          setError('')
          setDraft(Object.fromEntries(new FormData(event.currentTarget)))
        }}>
          <label>Vehicle or body type<input required name="vehicle" pattern=".*\S.*" defaultValue={previous?.vehicle ?? model} placeholder="Toyota Corolla or family SUV" /></label>
          <label>Preferred year or range<input name="year" defaultValue={previous?.year ?? year} placeholder="2015–2018 or flexible" /></label>
          <label>Maximum budget (₦)<input name="budget" required type="number" inputMode="numeric" min="1" max="999999999999" defaultValue={previous?.budget ?? budget} placeholder="12000000" /></label>
          <label>Condition<select name="condition" defaultValue={previous?.condition ?? initial.condition}><option>Flexible</option>{conditions.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>State<select name="state" required defaultValue={previous?.state ?? initial.state}><option value="">Choose state</option>{states.map(s => <option key={s}>{s}</option>)}</select></label>
          <label>Town or area<input name="town" defaultValue={previous?.town ?? initial.town} placeholder="e.g. Ibadan" /></label>
          <label>When do you need it?<select name="timing" defaultValue={previous?.timing}><option>Flexible</option><option>Within a month</option><option>In 1–3 months</option></select></label>
          <label>Must-haves and preferences<textarea name="preferences" defaultValue={previous?.preferences ?? [initial.collection,initial.fuel,initial.transmission].filter(Boolean).join(', ')} placeholder="Automatic, flexible on colour" /></label>
          <label>Preferred contact<select name="channel" defaultValue={previous?.channel}><option>WhatsApp</option><option>Phone call</option></select></label>
          <label>Nigerian mobile number<input name="contact" type="tel" required pattern="(0|[+]234)[789][0-9]{9}" placeholder="08012345678" title="Use 08012345678 or +2348012345678" /></label>
          <label>Where are you flexible?<select name="flexibility" defaultValue={previous?.flexibility}>
            <option>Exact requirements</option><option>Open to other years</option><option>Open to other states</option><option>Open to similar models</option>
          </select></label>
          <label className="follow-consent"><input type="checkbox" name="consent" required/>I agree to follow-up about this request through my chosen contact method.</label>
          <button className="primary-btn">Review request</button>
        </form>
        {draft && <div>
          <h2>Review your request</h2>
          <p>{draft.vehicle} · {draft.year || 'Any year'} · {draft.condition}</p>
          <p>{formatPrice(Number(draft.budget))} · {[draft.town, draft.state, draft.timing].filter(Boolean).join(' · ')}</p>
          <p>{draft.preferences}</p><p>{draft.flexibility} · Follow-up agreed</p><p>{draft.channel} · {draft.contact}</p>
          <p>This request carries no payment or reservation commitment.</p>
          {!live && !error && <label className="follow-consent"><input type="checkbox" checked={simulate} onChange={e=>setSimulate(e.target.checked)}/>Test a lost confirmation on the first save</label>}
          <div className="shop-row"><button disabled={submission.busy} onClick={() => setDraft(null)}>Edit</button><button className="primary-btn" disabled={submission.busy} onClick={save}>{live ? "Send request" : error ? "Retry save" : "Save demo request"}</button></div>
          {(error || submission.error) && <p role="alert">{error || submission.error}</p>}
        </div>}
      </>}
    </section>
  </Shell>
}
