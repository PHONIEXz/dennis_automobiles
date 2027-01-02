import {business,whatsapp} from './inventory'
import Filters from './components/Filters'
import { customer, Featured, MemberWelcome } from './pages/Access'
import { useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, ShieldCheck, MapPin, CarFront, Headset, Search, SlidersHorizontal, CheckCircle2 } from 'lucide-react'
import Header from './components/Header'
import VehicleCard from './components/VehicleCard'
import VehicleModal from './components/VehicleModal'
import EnquiryModal from './components/EnquiryModal'
import { useSavedVehicles } from './data/savedVehicles'
import { stock as vehicles } from './data/catalogue'
import { formatPrice } from './data/vehicles'

const states = ['Lagos', 'Oyo', 'Ogun']
const budgetLimits = [10_000_000, 20_000_000, 40_000_000, 50_000_000, 100_000_000, 150_000_000]

const buyerQuestions = [
  ['What is the difference between the vehicle conditions?', 'Brand New means the vehicle is listed as new. Foreign Used (Tokunbo) means it was previously used abroad. Locally Used (Nigerian Used) means it was previously used in Nigeria. Ask for the mileage, ownership and service history before deciding.'],
  ['What should I check before buying?', 'Ask for the chassis number (VIN), service history and applicable ownership, registration and customs documents. Request a viewing or independent inspection and confirm the final price and any additional fees before paying.'],
  ['Can I collect my vehicle or request delivery?', 'Tell us whether you prefer garage collection or delivery in Lagos, Oyo or Ogun. Include your town or area so the team can confirm availability, timing and costs before you commit.'],
  ['What if I cannot find the car I want?', 'Send an enquiry with your preferred make or body type, budget in naira, preferred condition and state. Mention any must-haves such as automatic transmission or room for a family.'],
]

const collections = ['All vehicles', 'Brand New', 'Foreign Used', 'Locally Used']

export default function App() {
  const member = customer()
  const [menuOpen, setMenuOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [condition, setCondition] = useState('All vehicles')
  const [type, setType] = useState('All types')
  const [location, setLocation] = useState('')
  const [budget, setBudget] = useState('')
  const [expanded, setExpanded] = useState(true)
  const [sort, setSort] = useState('featured')
  const [favourites, toggleFavourite] = useSavedVehicles()
  const [selected, setSelected] = useState(null)
  const [enquiry, setEnquiry] = useState(false)
  const [enquiryVehicle, setEnquiryVehicle] = useState(null)

  const filtered = useMemo(() => {
    const terms = search.toLowerCase().trim().split(/\s+/).filter(Boolean)
    let result = vehicles.filter(v => {
      const aliases = {
        'Foreign Used': 'Tokunbo',
        'Locally Used': 'Nigerian Used',
      }
      const searchable = `${v.year} ${v.name} ${v.location} ${v.town || ''} ${v.type} ${v.condition} ${aliases[v.condition] ?? ''} ${v.transmission} ${v.fuel}`.toLowerCase()
      const matchesSearch = terms.every(term => searchable.includes(term))
      const matchesCondition = condition === 'All vehicles' || v.condition === condition
      const matchesType = type === 'All types' || v.type === type
      const matchesLocation = !location || v.location === location
      const matchesBudget = !budget || v.price <= Number(budget)
      return matchesSearch && matchesCondition && matchesType && matchesLocation && matchesBudget
    })
    if (sort === 'price-low') result = [...result].sort((a,b) => a.price-b.price)
    if (sort === 'price-high') result = [...result].sort((a,b) => b.price-a.price)
    if (sort === 'newest') result = [...result].sort((a,b) => b.year-a.year)
    return result
  }, [search, condition, type, location, budget, sort])

  const previewSize = condition === 'All vehicles' ? 3 : 2
  const browseParams = new URLSearchParams({
    q: search, state: location, budget, type: type === 'All types' ? '' : type,
    condition: condition === 'All vehicles' ? '' : condition,
    sort: {'price-low':'Lowest price','price-high':'Highest price',newest:'Newest model'}[sort] || ''
  })
  const visibleVehicles = expanded ? filtered : filtered.slice(0, previewSize)

  function resetFilters() {
    setSearch('')
    setCondition('All vehicles')
    setType('All types')
    setLocation('')
    setBudget('')
    setExpanded(false)
  }

  const openEnquiry = vehicle => {
    if (!member) return window.location.assign('/login?next=/request-vehicle')
 setSelected(null); setEnquiryVehicle(vehicle || null); setEnquiry(true) }

  return (
    <>
      <Header menuOpen={menuOpen} setMenuOpen={setMenuOpen} member={member} />
      <main>
        {member ? <MemberWelcome name={member.name} /> : <>
        <section className="hero" id="home">
          <div className="hero-copy">
            <div className="eyebrow hero-eyebrow"><span /> A BETTER WAY TO FIND YOUR NEXT CAR</div>
            <h1>Good cars.<br /><em>Clear choices.</em></h1>
            <p className="hero-lead">Browse brand-new and used vehicles in Lagos, Oyo and Ogun. Search by model or filter by state and budget.</p>
            <div className="hero-actions">
              <a className="primary-btn" href="#inventory">Explore vehicles <ArrowUpRight size={17} /></a>
              <a className="text-link" href="#about">Discover our approach <ArrowRight size={16} /></a>
            </div>
            <div className="hero-proof">
              <div className="proof-icon"><ShieldCheck size={19} /></div>
              <div><strong>A more considered experience</strong><span>Helpful guidance from first look to handover.</span></div>
            </div>
          </div>
          <div className="hero-visual">
            <img src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1440&q=78" alt="Premium car photographed on a road" />
            <div className="hero-image-caption"><span>THE RIGHT DRIVE STARTS HERE</span><span>01 / 03</span></div>
            <div className="hero-side-note">DRIVE WITH CONFIDENCE</div>
          </div>
          <a href="#inventory" className="scroll-cue"><ArrowDown size={16} /> SCROLL TO EXPLORE</a>
        </section>

        <section className="trust-strip">
          <div><span className="trust-number">01</span><strong>Thoughtful selection</strong><small>Vehicles worth considering</small></div>
          <div><span className="trust-number">02</span><strong>Clear information</strong><small>Details that help you decide</small></div>
          <div><span className="trust-number">03</span><strong>Personal assistance</strong><small>Support when you need it</small></div>
        </section>

        </>}
        {member ? <section className="inventory section-pad" id="inventory">
          <div className="section-heading">
            <div><div className="eyebrow">VEHICLE COLLECTIONS</div><h2>Find your kind<br />of <em>drive.</em></h2></div>
            <p>Compare asking prices in naira and filter by condition, body type or state.</p>
          </div>
          <Filters value={search} onSearch={value => { setSearch(value); setExpanded(false) }}
            count={[condition !== 'All vehicles', type !== 'All types', location, budget, sort !== 'featured'].filter(Boolean).length}
            reset={() => { resetFilters(); setSearch(search); setSort('featured') }}>
              <select value={condition} onChange={e => { setCondition(e.target.value); setExpanded(false) }} aria-label="Condition">
                {collections.map(item => <option key={item}>{item}</option>)}
              </select>
              <select value={type} onChange={e => { setType(e.target.value); setExpanded(false) }} aria-label="Filter by vehicle type">
                <option>All types</option><option>SUV</option><option>Sedan</option>
              </select>
              <select value={location} onChange={e => { setLocation(e.target.value); setExpanded(false) }} aria-label="Filter by state">
                <option value="">All states</option>
                {states.map(state => <option key={state}>{state}</option>)}
              </select>
              <select value={budget} onChange={e => { setBudget(e.target.value); setExpanded(false) }} aria-label="Maximum budget">
                <option value="">Any budget</option>
                {budgetLimits.map(limit => <option key={limit} value={limit}>Up to {formatPrice(limit)}</option>)}
              </select>
              <select value={sort} onChange={e => { setSort(e.target.value); setExpanded(false) }} aria-label="Sort vehicles">
                <option value="featured">Featured</option><option value="newest">Newest first</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option>
              </select>
              <a className="text-link" href={'/catalogue?browse=1&' + browseParams}>Collections &amp; advanced filters →</a>
          </Filters>
          <div className="inventory-count" role="status">Showing {visibleVehicles.length} of {filtered.length} vehicles</div>
          {filtered.length ? <div className="vehicle-grid" id="vehicle-results">
            {visibleVehicles.map(vehicle => <VehicleCard key={vehicle.id} vehicle={vehicle} favourite={favourites.includes(vehicle.id)} onFavourite={toggleFavourite} onView={car => window.location.assign('/vehicles/' + car.id)} />)}
          </div> : <div className="empty-state"><SlidersHorizontal size={26} />{vehicles.length ? <><h3>No matching vehicles</h3><p>Try changing your search or filters.</p><button className="text-link" onClick={resetFilters}>Clear filters <ArrowRight size={16}/></button></> : <><h3>No vehicles listed yet</h3><p>Request a vehicle below and we’ll help you find one.</p></>}</div>}
          {filtered.length > previewSize && (
            <div className="inventory-more">
              <button
                type="button"
                className="primary-btn"
                aria-expanded={expanded}
                aria-controls="vehicle-results"
                onClick={() => setExpanded(current => !current)}
              >
                {expanded ? 'See fewer vehicles' : 'See more vehicles'} {expanded ? null : <ArrowDown size={17} />}
              </button>
            </div>
          )}
          <div className="shop-row">
            <a className="primary-btn" href={'/catalogue?' + browseParams}>Full catalogue</a>
            <a className="text-link" href={'/request-vehicle?' + new URLSearchParams({
              q: search, state: location, budget, type: type === 'All types' ? '' : type,
              condition: condition === 'All vehicles' ? '' : condition
            })}>Request a Vehicle <ArrowUpRight size={16} /></a>
          </div>
          {vehicles.some(car=>!car.managed) && <div className="inventory-note">Vehicles labelled Sample are for illustration only. Contact us to source a similar vehicle.</div>}
        </section>

        : <Featured />}
        <section className="about-section" id="about">
          <div className="about-image"><img src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=960&q=75" loading="lazy" alt="Sleek vehicle detail" /><span>THE DETAILS MATTER.</span></div>
          <div className="about-copy">
            <div className="eyebrow">THE DENNIS APPROACH</div>
            <h2>Buying a car should feel <em>straightforward.</em></h2>
            <p>We believe the experience should be as considered as the vehicle itself. That means useful information, a clear conversation and support that respects your time.</p>
            <div className="about-points">
              <div><CheckCircle2 /><span><strong>Know what you're considering</strong><small>Explore key vehicle details before you make an enquiry.</small></span></div>
              <div><CheckCircle2 /><span><strong>Speak to a real person</strong><small>Get help with questions, availability and next steps.</small></span></div>
              <div><CheckCircle2 /><span><strong>Choose your handover</strong><small>Request garage collection or ask about home delivery.</small></span></div>
            </div>
            <button className="primary-btn" onClick={() => openEnquiry()}>Talk to our team <ArrowUpRight size={17}/></button>
          </div>
        </section>

        <section className="process-section section-pad" id="process">
          <div className="section-heading">
            <div><div className="eyebrow">A SIMPLE JOURNEY</div><h2>From browsing<br />to <em>the road.</em></h2></div>
            <p>Take your time, ask the right questions and decide what works for you. Our team is here to help you move forward.</p>
          </div>
          <div className="process-grid">
            <div><span>01</span><CarFront /><h3>Explore</h3><p>Browse the collection and compare the vehicles that catch your eye.</p></div>
            <div><span>02</span><Headset /><h3>Enquire</h3><p>Ask about a vehicle, its details, availability or your preferred next step.</p></div>
            <div><span>03</span><MapPin /><h3>Arrange</h3><p>Discuss collection at the garage or request home delivery, subject to confirmation.</p></div>
          </div>
        </section>

        <section className="buyer-guide section-pad" id="buyer-guide">
          <div className="section-heading">
            <div><h2>Buying and <em>delivery</em></h2></div>
          </div>
          <div className="buyer-questions">
            {buyerQuestions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="cta-section">
          <div className="eyebrow">YOUR NEXT CHAPTER</div>
          <h2>Let's find the one<br />that feels <em>right.</em></h2>
          <p>Have a vehicle in mind or need a little direction? Start a conversation with us.</p>
          <button className="light-btn" onClick={() => openEnquiry()}>Start an enquiry <ArrowUpRight size={17}/></button>
        </section>
      </main>
      <footer className="site-footer">
        <div className="footer-top">
          <a className="text-link" href="/customer">{member ? 'Customer Dashboard' : 'Customer login'} <ArrowUpRight size={15} /></a>
          <button className="primary-btn" onClick={() => openEnquiry()}>Make an enquiry <ArrowUpRight size={16} /></button>
        </div>
        {business && <div className="business-contact">
          <a href={'mailto:'+business.email}>{business.email}</a>
          {business.phone && <a href={'tel:'+business.phone}>{business.phone}</a>}
          {business.whatsapp && <a href={'https://wa.me/'+whatsapp()}>WhatsApp</a>}
          {business.address && <span>{business.address}</span>}
          {business.hours && <span>{business.hours} (WAT)</span>}
          {business.delivery && <span className="delivery-note"><strong>Collection and delivery</strong>{business.delivery}</span>}
        </div>}
        <nav className="policy-links" aria-label="Customer information"><a href="/privacy">Privacy notice</a><a href="/terms">Terms of use</a></nav>
        <div className="footer-bottom" id="contact"><span>© {new Date().getFullYear()} Dennis Automobiles. All rights reserved.</span><span>Serving Oyo · Lagos · Ogun</span></div>
      </footer>
      <VehicleModal vehicle={selected} onClose={() => setSelected(null)} onEnquire={openEnquiry} />
      <EnquiryModal open={enquiry} onClose={() => {setEnquiry(false);setEnquiryVehicle(null)}} vehicle={enquiryVehicle} />
    </>
  )
}