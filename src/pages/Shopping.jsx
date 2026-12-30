import Filters from '../components/Filters'
import { Orders } from '../components/Order'
import Order from '../components/Order'
import { Comparison, Recent, Inspection, useRecent } from './BuyerTools'
import { useState, useEffect } from 'react'
import { ArrowUpRight, Heart, Search } from 'lucide-react'
import { vehicles, formatPrice } from '../data/vehicles'
import { useSavedVehicles } from '../data/savedVehicles'
import VehicleCard from '../components/VehicleCard'
import EnquiryModal from '../components/EnquiryModal'
import './shopping.css'

const states = ['Lagos', 'Oyo', 'Ogun']
const conditions = ['Brand New', 'Foreign Used', 'Locally Used']
const budgets = [10, 20, 40, 50, 100, 150].map(n => n * 1000000)
const makes = [...new Set(vehicles.map(car => car.name.startsWith('Range Rover') ? 'Range Rover' : car.name.split(' ')[0]))]
const params = new URLSearchParams(location.search)
const fields = ['q', 'make', 'state', 'budget', 'condition', 'type', 'year', 'sort']
const initial = Object.fromEntries(fields.map(key => [key, params.get(key) || '']))
const query = filters => new URLSearchParams(Object.entries(filters).filter(([, value]) => value)).toString()

function Shell({ children }) {
  return <div className="shop">
    <header className="shop-nav">
      <a href="/"><img src="/dennis-logo.webp" alt="Dennis Automobiles home" /></a>
      <a href="/catalogue">Catalogue</a>
      <a href="/orders">Orders</a>
      <a href="/customer?section=saved"><Heart size={17} /> Saved</a>
    </header>
    <main>{children}</main>
  </div>
}

function Choices({ label, value, options, change }) {
  return <select aria-label={label} value={value} onChange={e => change(e.target.value)}>
    <option value="">{label}</option>
    {options.map(item => <option key={item} value={item}>{typeof item === 'number' && item > 10000 ? 'Up to ' + formatPrice(item) : item}</option>)}
  </select>
}

export function OrderPage() {
  return <Shell>
    <section className="shop-panel">
      <h1>My orders</h1>
      <a href="/customer">← Customer dashboard</a>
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
  const change = key => value => update({ ...filters, [key]: value })
  const results = vehicles.filter(car => {
    const alias = car.condition === 'Foreign Used' ? 'tokunbo' : car.condition === 'Locally Used' ? 'nigerian used' : ''
    const text = [car.name, car.year, car.location, car.condition, car.type, car.fuel, car.transmission, alias].join(' ').toLowerCase()
    return filters.q.toLowerCase().trim().split(/\s+/).every(term => text.includes(term))
      && (!filters.make || car.name.startsWith(filters.make))
      && (!filters.state || filters.state === car.location)
      && (!filters.type || filters.type === car.type)
      && (!filters.year || Number(filters.year) === car.year)
      && (!filters.condition || filters.condition === car.condition)
      && (!filters.budget || car.price <= Number(filters.budget))
  })
  if (filters.sort === 'Lowest price') results.sort((a, b) => a.price - b.price)
  if (filters.sort === 'Highest price') results.sort((a, b) => b.price - a.price)
  if (filters.sort === 'Newest model') results.sort((a, b) => b.year - a.year)
  const requestLink = '/request-vehicle?' + suffix
  return <Shell>
    <div className="shop-intro">
      <div><p>Lagos · Oyo · Ogun</p><h1>Vehicle catalogue</h1></div>
      <a className="light-btn" href={requestLink}>Request a Vehicle <ArrowUpRight size={17} /></a>
    </div>
    <div className="shop-row">
      <a href="/compare">Compare vehicles ↗</a>
      <a href="#recent">Recently viewed ↓</a>
    </div>
    <Filters value={filters.q} onSearch={change('q')}
      count={fields.filter(key => key !== 'q' && filters[key]).length}
      reset={() => update({ ...Object.fromEntries(fields.map(key => [key, ''])), q: filters.q })}>
      <Choices label="All makes" options={makes} value={filters.make} change={change('make')} />
      <Choices label="All states" options={states} value={filters.state} change={change('state')} />
      <Choices label="Any budget" options={budgets} value={filters.budget} change={change('budget')} />
      <Choices label="Any condition" options={conditions} value={filters.condition} change={change('condition')} />
      <Choices label="Body type" options={['SUV', 'Sedan']} value={filters.type} change={change('type')} />
      <Choices label="Model year" options={[...new Set(vehicles.map(car => car.year))].sort().reverse()} value={filters.year} change={change('year')} />
      <Choices label="Featured" options={['Lowest price', 'Highest price', 'Newest model']} value={filters.sort} change={change('sort')} />
    </Filters>
    <div className="shop-row"><span role="status">{results.length} sample {results.length === 1 ? 'listing' : 'listings'}</span>
      <button onClick={() => update(Object.fromEntries(fields.map(key => [key, ''])))}>Clear filters</button>
    </div>
    <div className="vehicle-grid">{results.map(car =>
      <VehicleCard key={car.id} vehicle={car} favourite={saved.includes(car.id)} onFavourite={toggle}
        onView={() => location.assign('/vehicles/' + car.id + '?' + suffix)} />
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
  const car = vehicles.find(item => String(item.id) === location.pathname.split('/')[2])
  const [saved, toggle] = useSavedVehicles()
  useRecent(car)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (car) document.title = car.year + ' ' + car.name + ' | Dennis Automobiles'
  }, [car])
  if (!car) return <Shell><h1>Listing unavailable</h1><a href="/catalogue">Browse vehicles</a> · <a href="/request-vehicle">Request a Vehicle</a></Shell>
  const share = [car.year, car.name, car.location, formatPrice(car.price), 'Sample listing', location.origin + '/vehicles/' + car.id].join(' · ')
  const preferences = { q: car.name, year: car.year, state: car.location, condition: car.condition, type: car.type }
  return <Shell>
    <a href={'/catalogue?' + query(initial)}>← Back to catalogue</a>
    <article className="shop-detail">
      <div>
        <img src={car.image} alt="Illustrative vehicle photograph" />
        <p>Sample listing · Illustrative photograph</p>
      </div>
      <div>
        <p>{car.location} State · {car.condition}</p>
        <h1>{car.year} {car.name}</h1>
        <strong className="shop-price">{formatPrice(car.price)}</strong>
        <p>{car.description}</p>
        <dl>{[['Body', car.type], ['Mileage', car.mileage], ['Fuel', car.fuel], ['Transmission', car.transmission]].map(([key, value]) =>
          <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        <Order car={car} />
        <button className="text-link" onClick={() => setOpen(true)}>Enquire about this vehicle</button>
        <div className="shop-row">
          <button aria-pressed={saved.includes(car.id)} onClick={() => toggle(car.id)}>{saved.includes(car.id) ? 'Remove from saved' : 'Save vehicle'}</button>
          <a href={'/compare?ids=' + car.id}>Compare vehicle</a>
          <a href={'https://wa.me/?text=' + encodeURIComponent(share)}>Share on WhatsApp ↗</a>
        </div>
        <Inspection car={car} />
      </div>
    </article>
    <div className="shop-panel">
      <h2>Before you arrange a viewing</h2>
      <p>Confirm availability, engine size, drivetrain and fuel consumption. Ask for the inspection report, known faults, service history and relevant customs and registration documents. These details await verification.</p>
      <p>Request an itemised quote including any extra charges. Ask about garage collection or delivery to your town in Lagos, Oyo or Ogun.</p>
      <a href={'/request-vehicle?' + query(preferences)}>Request a similar vehicle →</a>
    </div>
    <EnquiryModal open={open} onClose={() => setOpen(false)} vehicle={car} />
  </Shell>
}

export function VehicleRequest() {
  const [draft, setDraft] = useState(null)
  const [receipt, setReceipt] = useState('')
  const [error, setError] = useState('')
  const model = [initial.make, initial.q, initial.type].filter(Boolean).join(' ')
  function save() {
    try {
      const requests = JSON.parse(sessionStorage.getItem('demoRequests') || '[]')
      const reference = 'DA-' + crypto.randomUUID().slice(0, 8).toUpperCase()
      const { contact, ...preferences } = draft
      sessionStorage.setItem('demoRequests', JSON.stringify([{ ...preferences, reference }, ...requests]))
      setReceipt(reference)
    } catch {
      setError('Browser storage is unavailable. Enable site storage and try again.')
    }
  }
  return <Shell>
    <a href={'/catalogue?' + query(initial)}>← Catalogue</a>
    <section className="shop-panel request">
      <h1>Request a Vehicle</h1>
      {receipt ? <div role="status">
        <h2>Demo request saved · {receipt}</h2>
        <p>Only this browser tab has the request. Contact details were excluded. The dealership has not received it.</p>
        <a href="/customer?section=requests">View my requests →</a>
      </div> : <>
        <p>Preview a sourcing request for a car you want. Use sample contact details. This demo saves preferences in this tab only.</p>
        <form hidden={Boolean(draft)} onSubmit={event => {
          event.preventDefault()
          setDraft(Object.fromEntries(new FormData(event.currentTarget)))
        }}>
          <label>Vehicle or body type<input required name="vehicle" pattern=".*\S.*" defaultValue={model} placeholder="Toyota Corolla or family SUV" /></label>
          <label>Preferred year or range<input name="year" defaultValue={initial.year} placeholder="2015–2018 or flexible" /></label>
          <label>Maximum budget (₦)<input name="budget" required type="number" inputMode="numeric" min="1" max="999999999999" defaultValue={initial.budget} placeholder="12000000" /></label>
          <label>Condition<select name="condition" defaultValue={initial.condition}><option>Flexible</option>{conditions.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>State<select name="state" required defaultValue={initial.state}><option value="">Choose state</option>{states.map(s => <option key={s}>{s}</option>)}</select></label>
          <label>Town or area<input name="town" placeholder="e.g. Ibadan" /></label>
          <label>When do you need it?<select name="timing"><option>Flexible</option><option>Within a month</option><option>In 1–3 months</option></select></label>
          <label>Must-haves and preferences<textarea name="preferences" placeholder="Automatic, flexible on colour" /></label>
          <label>Preferred contact<select name="channel"><option>WhatsApp</option><option>Phone call</option></select></label>
          <label>Nigerian mobile number<input name="contact" type="tel" required pattern="(0|[+]234)[789][0-9]{9}" placeholder="08012345678" title="Use 08012345678 or +2348012345678" /></label>
          <button className="primary-btn">Review request</button>
        </form>
        {draft && <div>
          <h2>Review your request</h2>
          <p>{draft.vehicle} · {draft.year || 'Any year'} · {draft.condition}</p>
          <p>{formatPrice(Number(draft.budget))} · {[draft.town, draft.state, draft.timing].filter(Boolean).join(' · ')}</p>
          <p>{draft.preferences}</p><p>{draft.channel} · {draft.contact}</p>
          <p>This request carries no payment or reservation commitment.</p>
          <div className="shop-row"><button onClick={() => setDraft(null)}>Edit</button><button className="primary-btn" onClick={save}>Save demo request</button></div>
          {error && <p role="alert">{error}</p>}
        </div>}
      </>}
    </section>
  </Shell>
}
