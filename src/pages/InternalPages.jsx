import Unread from '../components/Unread'
import Security from './Security'
import DashboardNav,{useDashboardSection,heading} from './DashboardNav'
import SalesQueue from '../SalesQueue'
import LiveOrder from '../components/LiveOrder'
import WorkQueue from '../WorkQueue'
import {customerApi} from '../workflows'
import {Inspection} from './BuyerTools'
import { House, LogOut, CarFront, ArrowLeftRight } from 'lucide-react'
import { Services, useNotificationState, Profile, Support, profile } from './Services'
import Overview from './Overview'
import { customer, signOut } from './Access'
import { Recent } from './BuyerTools'
import { useState } from 'react'
import { ArrowUpRight, Heart } from 'lucide-react'
import VehicleCard from '../components/VehicleCard'
import { useSavedVehicles } from '../data/savedVehicles'
import { vehicles } from '../data/vehicles'
import './internal.css'
import './dashboard.css'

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
        <DashboardNav section={section} change={change}/>
        <button className="desk-exit" onClick={signOut}><LogOut size={18}/>Sign out</button>
      </aside>
      <div className="desk-body">
        <Unread section={section} change={change}>
        {section==='Overview' && <div className="desk-hero">
          <span>Customer dashboard</span>
          <h1>Welcome, {name}</h1>
          <div><a href="/catalogue">Browse vehicles <ArrowUpRight size={18}/></a>
          <a href="/request-vehicle">Request a vehicle</a></div>
        </div>}
        {children}
      </Unread>
      </div>
    </main>
  </div>
}

export function CustomerPage() {
  const [name,setName] = useState(() => profile().name || customer().name)
  const [section,change]=useDashboardSection()
  const notifications=useNotificationState(section)
  const [saved, toggleSaved] = useSavedVehicles()
  const shortlist = vehicles.filter(vehicle => saved.includes(vehicle.id))

  return (
    <PageFrame notifications={notifications} section={section} change={change} name={name}>
      <section className={section==='Overview'?'desk-overview':'internal-panel'}>
        {section!=='Overview' && <div className="internal-panel-heading">
          <h1>{heading(section)}</h1>
          <button className="text-link" onClick={()=>change('Overview')}>Back to overview</button>
        </div>}
        {section==='Notifications' && <Services notifications={notifications} section={section} change={change} panel />}
        {section === 'Security' && <Security/>}
        {section === 'Profile' && <Profile onSave={setName} />}
        {section === 'Support' && <Support />}
        {section === 'Overview' && <Overview activity={notifications[2]} shortlist={shortlist} change={change} />}
        {section === 'Orders' && <SalesQueue kind="orders"/>}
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
        {section === 'Inspections' && <WorkQueue api={customerApi} cars={vehicles} path="inspections"/>}
        {section === 'Requests' && <WorkQueue api={customerApi} cars={vehicles} path="vehicle-requests" booking={(id,reference)=>{
          const car = vehicles.find(v=>v.id===id)
          return car && <Inspection car={car} sourcingRef={reference}/>
        }}/>}
        {section === 'Enquiries' && <WorkQueue api={customerApi} cars={vehicles} path="enquiries"/>}
        {section === 'Reservations' &&
          <SalesQueue kind="reservations" renderOrder={row=><LiveOrder orderOnly car={{id:row.vehicleId,name:row.title,price:row.price}}/>}/>}
      </section>
    </PageFrame>
  )
}

