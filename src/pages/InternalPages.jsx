import { Services, Countdown, Profile, Support, profile } from './Services'
import Overview from './Overview'
import { customer } from './Access'
import { Reservations } from '../components/Reservation'
import { Orders } from '../components/Order'
import { Recent, Inspections } from './BuyerTools'
import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, CalendarDays, CarFront, Heart, Inbox, Truck } from 'lucide-react'
import VehicleCard from '../components/VehicleCard'
import VehicleModal from '../components/VehicleModal'
import EnquiryModal from '../components/EnquiryModal'
import { useSavedVehicles } from '../data/savedVehicles'
import { formatPrice, vehicles } from '../data/vehicles'
import './internal.css'

const exampleEnquiries = [
  { vehicleId: 2, title: 'Viewing request', note: 'Wants to inspect the vehicle in Oyo.', status: 'Awaiting reply' },
  { vehicleId: 4, title: 'Delivery quote', note: 'Asked for a quote to Abeokuta, Ogun.', status: 'Replied' },
]

const exampleFulfilment = [
  { vehicleId: 1, title: 'Reservation request', note: 'Check returning-customer eligibility before approving a hold of up to 30 days.', status: 'Needs review' },
  { vehicleId: 5, title: 'Garage collection', note: 'Confirm the collection location and appointment with the buyer.', status: 'To schedule' },
]

function PageFrame({ title, description, notice, children }) {
  return (
    <div className="internal-page">
      <header className="internal-header">
        <a className="brand" href="/" aria-label="Dennis Automobiles home">
          <img className="brand-logo" src="/dennis-logo.webp" alt="Dennis Automobiles" />
        </a>
        <a className="internal-home" href="/"><ArrowLeft size={15} /> Dealership</a>
      </header>
      <main className="internal-main">
        <div className="internal-intro">
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <p className="internal-notice">{notice}</p>
        {children}
      </main>
    </div>
  )
}

function SectionSelector({ options, value, onChange }) {
  return (
    <div className="collection-options internal-options" role="group" aria-label="Dashboard sections">
      {options.map(option => (
        <button key={option} className="collection-option" type="button" aria-pressed={value === option} onClick={() => onChange(option)}>
          {option}
        </button>
      ))}
    </div>
  )
}

function Requests() {
  let requests
  try {
    requests = JSON.parse(sessionStorage.getItem('demoRequests') || '[]')
  } catch {
    return <p>Storage unavailable in this browser.</p>
  }
  return <>
    <p>Demo requests in this tab only</p>
    <a className="text-link" href="/request-vehicle">Request a Vehicle</a>
    {requests.length === 0 && <p>No requests yet.</p>}
    <ul className="internal-records">
      {requests.map(request => <li key={request.reference}>
        <div>
          <h3>{request.vehicle} · {request.year || 'Any year'}</h3>
          <p>{request.reference} · {request.condition} · {formatPrice(Number(request.budget))}</p>
          <p>{[request.town, request.state, request.timing, request.channel].filter(Boolean).join(' · ')}</p>
          <p>{request.preferences}</p>
        </div>
        <span className="internal-status">Demo</span>
      </li>)}
    </ul>
  </>
}

function RecordList({ records }) {
  return (
    <ul className="internal-records">
      {records.map(record => (
        <li key={record.title}>
          <div>
            <h3>{record.title}</h3>
            <strong>{vehicles.find(vehicle => vehicle.id === record.vehicleId)?.name}</strong>
            <p>{record.note}</p>
          </div>
          <span className="internal-status">{record.status}</span>
        </li>
      ))}
    </ul>
  )
}

export function CustomerPage() {
  const [name,setName] = useState(() => profile().name || customer().name)
  const [section, setSection] = useState(() => {
    const tab = new URLSearchParams(location.search).get('section')
    if (tab === 'reservations') return 'Reservations'
    if (tab === 'orders') return 'Orders'
    if (tab === 'inspections') return 'Inspections'
    return tab === 'requests' ? 'Requests' : tab === 'saved' ? 'Saved vehicles' : 'Overview'
  })
  const [saved, toggleSaved] = useSavedVehicles()
  const [selected, setSelected] = useState(null)
  const [enquiry, setEnquiry] = useState(null)
  const shortlist = vehicles.filter(vehicle => saved.includes(vehicle.id))

  return (
    <PageFrame
      title={`Welcome, ${name}`}
      description="Check your latest order, manage reservation requests and revisit saved vehicles."
      notice="Demo orders and requests stay in this tab. No payment or vehicle hold is made. Enquiries are examples."
    >
      <Services section={section} change={setSection} />
      <SectionSelector options={['Overview', 'Orders', 'Reservations', 'Saved vehicles', 'Recently viewed', 'Requests', 'Inspections', 'Enquiries']} value={section} onChange={setSection} />
      <section className="internal-panel" hidden={section === "Notifications"}>
        <div className="internal-panel-heading">
          <h2>{section}</h2>
          <a className="text-link" href="/catalogue">Browse vehicles <ArrowUpRight size={16} /></a>
        </div>
        {section === 'Profile' && <Profile onSave={setName} />}
        {section === 'Support' && <Support />}
        {section === 'Overview' && <Overview />}
        {section === 'Orders' && <><a className="text-link" href="/orders">Open orders page →</a><Orders /></>}
        {section === 'Recently viewed' && <Recent />}
        {section === 'Saved vehicles' && (shortlist.length ? (
          <div className="vehicle-grid">
            {shortlist.map(vehicle => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} favourite onFavourite={toggleSaved} onView={car => window.location.assign('/vehicles/' + car.id)} />
            ))}
          </div>
        ) : (
          <div className="internal-empty">
            <Heart size={26} />
            <h3>Your shortlist is empty</h3>
            <p>Tap the heart on a vehicle to save it here.</p>
            <a className="primary-btn" href="/catalogue">Find a vehicle <ArrowUpRight size={16} /></a>
          </div>
        ))}
        {section === 'Inspections' && <Inspections />}
        {section === 'Requests' && <Requests />}
        {section === 'Enquiries' && <RecordList records={exampleEnquiries.slice(0, 1)} />}
        {section === 'Reservations' && <><Reservations /><Countdown /></>}
      </section>
      <VehicleModal vehicle={selected} onClose={() => setSelected(null)} onEnquire={vehicle => {
        setSelected(null)
        setEnquiry(vehicle)
      }} />
      <EnquiryModal key={enquiry?.id} open={Boolean(enquiry)} onClose={() => setEnquiry(null)} vehicle={enquiry} />
    </PageFrame>
  )
}

export function AdminPage() {
  const [section, setSection] = useState('Inventory')
  const [query, setQuery] = useState('')
  const listingResults = vehicles.filter(vehicle =>
    `${vehicle.name} ${vehicle.location} ${vehicle.condition}`.toLowerCase().includes(query.trim().toLowerCase())
  )

  return (
    <PageFrame
      title="Dealership administration"
      description="Review stock, customer enquiries and upcoming handovers."
      notice="Read-only design preview with sample records. Staff access and live operations will be connected to the backend."
    >
      <div className="internal-metrics">
        {[
          ['Sample listings', vehicles.length, CarFront],
          ['Awaiting reply', exampleEnquiries.filter(record => record.status === 'Awaiting reply').length, Inbox],
          ['Reservations to review', exampleFulfilment.filter(record => record.status === 'Needs review').length, CalendarDays],
          ['Handovers to schedule', exampleFulfilment.filter(record => record.status === 'To schedule').length, Truck],
        ].map(([label, count, Icon]) => (
          <div key={label}><Icon size={20} /><strong>{count}</strong><span>{label}</span></div>
        ))}
      </div>
      <SectionSelector options={['Inventory', 'Requests', 'Inspections', 'Enquiries', 'Reservations and fulfilment']} value={section} onChange={setSection} />
      <section className="internal-panel">
        <div className="internal-panel-heading">
          <h2>{section}</h2>
          {section === 'Inventory' && (
            <label className="internal-search">
              Search inventory
              <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Model, state or condition" />
            </label>
          )}
        </div>
        {section === 'Inventory' && (
          <ul className="internal-records" aria-label="Sample inventory">
            {listingResults.map(vehicle => (
              <li key={vehicle.id}>
                <div>
                  <h3>{vehicle.year} {vehicle.name}</h3>
                  <p>{vehicle.location} · {vehicle.condition}</p>
                </div>
                <strong>{formatPrice(vehicle.price)}</strong>
              </li>
            ))}
            {!listingResults.length && <li>No vehicles match your search.</li>}
          </ul>
        )}
        {section === 'Inspections' && <Inspections />}
        {section === 'Requests' && <Requests />}
        {section === 'Enquiries' && <RecordList records={exampleEnquiries} />}
        {section === 'Reservations and fulfilment' && <RecordList records={exampleFulfilment} />}
      </section>
    </PageFrame>
  )
}
