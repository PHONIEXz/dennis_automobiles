import SalesQueue from '../SalesQueue'
import LiveOrder from '../components/LiveOrder'
import {live} from '../inventory'
import WorkQueue from '../WorkQueue'
import {customerApi} from '../workflows'
import {Inspection} from './BuyerTools'
import Requests from './Requests'
import { House, LayoutGrid, ShoppingBag, CalendarDays, History, Search, CalendarCheck, MessagesSquare, LogOut, CarFront, ArrowLeftRight } from 'lucide-react'
import { Services, useNotificationState, Countdown, Profile, Support, profile } from './Services'
import Overview from './Overview'
import { customer, signOut } from './Access'
import { Reservations } from '../components/Reservation'
import { Orders } from '../components/Order'
import { Recent, Inspections } from './BuyerTools'
import { useState } from 'react'
import { ArrowUpRight, Heart } from 'lucide-react'
import VehicleCard from '../components/VehicleCard'
import VehicleModal from '../components/VehicleModal'
import EnquiryModal from '../components/EnquiryModal'
import { useSavedVehicles } from '../data/savedVehicles'
import { vehicles } from '../data/vehicles'
import './internal.css'
import './dashboard.css'

const exampleEnquiries = [
  { vehicleId: 2, title: 'Viewing request', note: 'Wants to inspect the vehicle in Oyo.', status: 'Awaiting reply' },
  { vehicleId: 4, title: 'Delivery quote', note: 'Asked for a quote to Abeokuta, Ogun.', status: 'Replied' },
]

const sections = [
  ['overview','Overview',LayoutGrid], ['orders','Orders',ShoppingBag],
  ['reservations','Reservations',CalendarDays], ['saved','Saved vehicles',Heart],
  ['recent','Recently viewed',History], ['requests','Requests',Search],
  ['inspections','Inspections',CalendarCheck], ['enquiries','Enquiries',MessagesSquare]
]
const accounts = ['Notifications','Profile','Support']
const links = [...sections,...accounts.map(label=>[label.toLowerCase(),label])]

function PageFrame({section,change,name,children,notifications}) {
  return <div className="internal-page customer-space">
    <header className="desk-top">
      <a href="/home"><House size={19}/> Home</a>
      <a href="/catalogue"><CarFront size={19}/> Catalogue</a>
      <a href="/compare"><ArrowLeftRight size={19}/> Compare</a>
      <Services notifications={notifications} section={section} change={change} />
    </header>
    <main className="desk-layout">
      <aside className="desk-menu">
        <div className="desk-person"><b>{name.slice(0,1).toUpperCase()}</b><div><strong>{name}</strong><small>Customer dashboard</small></div></div>
        <nav aria-label="Dashboard sections">{sections.map(([key,label,Icon])=>
          <button key={key} aria-pressed={section===label} onClick={()=>change(label)}><Icon size={19}/>{label}</button>
        )}</nav>
        <select aria-label="Dashboard section" value={section} onChange={e=>change(e.target.value)}>
          {links.map(([key,label])=><option key={key}>{label}</option>)}
        </select>
        <button className="desk-exit" onClick={signOut}><LogOut size={18}/>Sign out</button>
      </aside>
      <div className="desk-body">
        {section==='Overview' && <div className="desk-hero">
          <span>Customer dashboard</span>
          <h1>Welcome, {name}</h1>
          <div><a href="/catalogue">Browse vehicles <ArrowUpRight size={18}/></a>
          <a href="/request-vehicle">Request a vehicle</a></div>
        </div>}
        {children}
        <p className="desk-note">{live?'Enquiries, inspections and sourcing requests go to the dealership. Sample vehicles are for illustration only.':'Demo account · Activity stays in this tab. No payments or holds are made. Enquiries are examples.'}</p>
      </div>
    </main>
  </div>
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
    return links.find(([key])=>key===tab)?.[1] || 'Overview'
  })
  const notifications = useNotificationState(section)
  function change(next) {
    const key = links.find(([,label])=>label===next)[0]
    window.history.replaceState(null,'','/customer?section='+key)
    setSection(next)
    window.scrollTo(0,0)
  }
  const [saved, toggleSaved] = useSavedVehicles()
  const [selected, setSelected] = useState(null)
  const [enquiry, setEnquiry] = useState(null)
  const shortlist = vehicles.filter(vehicle => saved.includes(vehicle.id))

  return (
    <PageFrame notifications={notifications} section={section} change={change} name={name}>
      <section className={section==='Overview'?'desk-overview':'internal-panel'}>
        {section!=='Overview' && <div className="internal-panel-heading">
          <h1>{section}</h1>
          <button className="text-link" onClick={()=>change('Overview')}>Back to overview</button>
        </div>}
        {section==='Notifications' && <Services notifications={notifications} section={section} change={change} panel />}
        {section === 'Profile' && <Profile onSave={setName} />}
        {section === 'Support' && <Support />}
        {section === 'Overview' && <Overview activity={notifications[2]} shortlist={shortlist} change={change} />}
        {section === 'Orders' && (live ? <SalesQueue kind="orders"/> : <><a className="text-link" href="/orders">Open orders page →</a><Orders /></>)}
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
        {section === 'Inspections' && (live ? <WorkQueue api={customerApi} cars={vehicles} path="inspections"/> : <Inspections />)}
        {section === 'Requests' && (live ? <WorkQueue api={customerApi} cars={vehicles} path="vehicle-requests" booking={(id,reference)=>{
          const car = vehicles.find(v=>v.id===id)
          return car && <Inspection car={car} sourcingRef={reference}/>
        }}/> : <Requests />)}
        {section === 'Enquiries' && (live ? <WorkQueue api={customerApi} cars={vehicles} path="enquiries"/> : <RecordList records={exampleEnquiries.slice(0, 1)} />)}
        {section === 'Reservations' && (live ?
          <SalesQueue kind="reservations" renderOrder={row=><LiveOrder orderOnly car={{id:row.vehicleId,name:row.title,price:row.price}}/>}/> :
          <><Reservations /><Countdown /></>)}
      </section>
      <VehicleModal vehicle={selected} onClose={() => setSelected(null)} onEnquire={vehicle => {
        setSelected(null)
        setEnquiry(vehicle)
      }} />
      <EnquiryModal key={enquiry?.id} open={Boolean(enquiry)} onClose={() => setEnquiry(null)} vehicle={enquiry} />
    </PageFrame>
  )
}

