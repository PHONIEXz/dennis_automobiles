import { useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, ShieldCheck, MapPin, CarFront, Headset, Search, SlidersHorizontal, CheckCircle2 } from 'lucide-react'
import Header from './components/Header'
import VehicleCard from './components/VehicleCard'
import VehicleModal from './components/VehicleModal'
import EnquiryModal from './components/EnquiryModal'
import { vehicles } from './data/vehicles'

const collections = ['All vehicles', 'Brand New', 'Foreign Used', 'Locally Used']

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [condition, setCondition] = useState('All vehicles')
  const [type, setType] = useState('All types')
  const [expanded, setExpanded] = useState(false)
  const [sort, setSort] = useState('featured')
  const [favourites, setFavourites] = useState([])
  const [selected, setSelected] = useState(null)
  const [enquiry, setEnquiry] = useState(false)
  const [enquiryVehicle, setEnquiryVehicle] = useState(null)

  const filtered = useMemo(() => {
    let result = vehicles.filter(v => {
      const matchesSearch = `${v.name} ${v.location} ${v.type} ${v.condition}`.toLowerCase().includes(search.toLowerCase())
      const matchesCondition = condition === 'All vehicles' || v.condition === condition
      const matchesType = type === 'All types' || v.type === type
      return matchesSearch && matchesCondition && matchesType
    })
    if (sort === 'price-low') result = [...result].sort((a,b) => a.price-b.price)
    if (sort === 'price-high') result = [...result].sort((a,b) => b.price-a.price)
    if (sort === 'newest') result = [...result].sort((a,b) => b.year-a.year)
    return result
  }, [search, condition, type, sort])

  const previewSize = condition === 'All vehicles' ? 3 : 2
  const visibleVehicles = expanded ? filtered : filtered.slice(0, previewSize)

  function resetFilters() {
    setSearch('')
    setCondition('All vehicles')
    setType('All types')
    setExpanded(false)
  }

  const openEnquiry = vehicle => { setSelected(null); setEnquiryVehicle(vehicle || null); setEnquiry(true) }
  const toggleFavourite = id => setFavourites(current => current.includes(id) ? current.filter(x => x !== id) : [...current, id])

  return (
    <>
      <Header menuOpen={menuOpen} setMenuOpen={setMenuOpen} onEnquire={() => openEnquiry()} />
      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <div className="eyebrow hero-eyebrow"><span /> A BETTER WAY TO FIND YOUR NEXT CAR</div>
            <h1>Good cars.<br /><em>Clear choices.</em></h1>
            <p className="hero-lead">Find a vehicle that fits your life. Explore a considered selection of brand-new and pre-owned cars with Dennis Automobiles.</p>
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
            <img src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=90" alt="Premium car photographed on a road" />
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

        <section className="inventory section-pad" id="inventory">
          <div className="section-heading">
            <div><div className="eyebrow">VEHICLE COLLECTIONS</div><h2>Find your kind<br />of <em>drive.</em></h2></div>
            <p>From everyday comfort to something extraordinary, explore vehicles selected to meet different needs and different journeys.</p>
          </div>
          <div className="collection-options" role="group" aria-label="Vehicle collections">
            {collections.map(collection => (
              <button
                key={collection}
                type="button"
                className="collection-option"
                aria-pressed={condition === collection}
                onClick={() => {
                  setCondition(collection)
                  setExpanded(false)
                }}
              >
                {collection}
              </button>
            ))}
          </div>
          <div className="inventory-toolbar">
            <div className="inventory-count" role="status">Showing <span>{visibleVehicles.length}</span> of {filtered.length} {filtered.length === 1 ? 'vehicle' : 'vehicles'}</div>
            <div className="filter-controls">
              <div className="search-box"><Search size={16} /><input value={search} onChange={e => { setSearch(e.target.value); setExpanded(false) }} placeholder="Search vehicles" aria-label="Search vehicles" /></div>
              <select value={type} onChange={e => { setType(e.target.value); setExpanded(false) }} aria-label="Filter by vehicle type">
                <option>All types</option><option>SUV</option><option>Sedan</option>
              </select>
              <select value={sort} onChange={e => { setSort(e.target.value); setExpanded(false) }} aria-label="Sort vehicles">
                <option value="featured">Featured</option><option value="newest">Newest first</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option>
              </select>
            </div>
          </div>
          {filtered.length ? <div className="vehicle-grid" id="vehicle-results">
            {visibleVehicles.map(vehicle => <VehicleCard key={vehicle.id} vehicle={vehicle} favourite={favourites.includes(vehicle.id)} onFavourite={toggleFavourite} onView={setSelected} />)}
          </div> : <div className="empty-state"><SlidersHorizontal size={26} /><h3>No matching vehicles</h3><p>Try changing your search or filters.</p><button className="text-link" onClick={resetFilters}>Clear filters <ArrowRight size={16}/></button></div>}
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
          <div className="inventory-note">Vehicle listings shown are sample content for the initial build. Prices, specifications and availability must be verified and replaced with dealership-approved information.</div>
        </section>

        <section className="about-section" id="about">
          <div className="about-image"><img src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=85" alt="Sleek vehicle detail" /><span>THE DETAILS MATTER.</span></div>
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

        <section className="cta-section">
          <div className="eyebrow">YOUR NEXT CHAPTER</div>
          <h2>Let's find the one<br />that feels <em>right.</em></h2>
          <p>Have a vehicle in mind or need a little direction? Start a conversation with us.</p>
          <button className="light-btn" onClick={() => openEnquiry()}>Start an enquiry <ArrowUpRight size={17}/></button>
        </section>
      </main>
      <footer className="site-footer">
        <div className="footer-top">
          <a className="brand footer-brand" href="#home"><img className="brand-logo" src="/dennis-logo.webp" alt="Dennis Automobiles home" /></a>
          <p>A considered way to find your next vehicle.</p>
          <button className="primary-btn" onClick={() => openEnquiry()}>Make an enquiry <ArrowUpRight size={16} /></button>
        </div>
        <div className="footer-bottom" id="contact"><span>© {new Date().getFullYear()} Dennis Automobiles. All rights reserved.</span><span>Serving Oyo · Lagos · Ogun</span></div>
      </footer>
      <VehicleModal vehicle={selected} onClose={() => setSelected(null)} onEnquire={openEnquiry} />
      <EnquiryModal open={enquiry} onClose={() => {setEnquiry(false);setEnquiryVehicle(null)}} vehicle={enquiryVehicle} />
    </>
  )
}