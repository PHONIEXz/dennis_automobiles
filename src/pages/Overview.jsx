import {describe,wat} from '../fulfilment'
import { CalendarDays, ShoppingBag } from 'lucide-react'
import { vehicles, formatPrice } from '../data/vehicles'
import { customer } from './Access'
import { ArrowUpRight, CalendarCheck, Search, MessagesSquare, Headphones } from 'lucide-react'
import './overview.css'

function PurchaseCard({activity,change,hold=false}) {
  const title=hold?'Reservations':'Orders'
  const Icon=hold?CalendarDays:ShoppingBag
  const rows=hold?activity?.holds:activity?.orders
  const row=rows?.find(item=>['PENDING','APPROVED'].includes(item.status)) || rows?.[0]
  const status=row?.status.toLowerCase()
  const empty=hold?(customer().returning?'Request a hold for up to 30 days on an available vehicle.':'Reservations are available after a verified purchase.'):'Your order and handover updates will appear here.'
  return <article className="activity-card">
    <header><Icon size={20}/>{title}{row && <strong>{status==='pending'?'Awaiting approval':status[0].toUpperCase()+status.slice(1)}</strong>}</header>
    {row ? <>
      <h3>{row.title}</h3>
      <p>{hold ? (status==='approved'?'Reserved until '+wat(row.expiresAt):row.days+' days requested') :
        (row.events?.[0]?describe(row.events[0]):row.method)}</p>
    </> : <p>{activity===undefined?'Loading…':!rows?'Updates unavailable. Open this section to retry.':empty}</p>}
    <button className="text-link" onClick={()=>change(title)}>View {title.toLowerCase()} →</button>
  </article>
}

export default function Overview({shortlist,change,activity}) {
  const recent = (customer().recent || []).map(id=>vehicles.find(v=>v.id===id)).filter(Boolean)
  const picks = shortlist.length ? shortlist : recent.length ? recent : vehicles.filter(v=>v.availability==='Available')
  const more = shortlist.length ? 'Saved vehicles' : recent.length ? 'Recently viewed' : null
  const today = new Date().toLocaleDateString('sv-SE',{timeZone:'Africa/Lagos'})
  const inspection = ((activity?.bookings || []).filter(b=>!b.cancelledAt)).filter(item=>item.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0]
  const active=activity?.requests?.find(r=>r.status!=="CLOSED")
  return <>
    <div className="activity-grid">
      <PurchaseCard activity={activity} change={change}/>
      <PurchaseCard activity={activity} hold change={change}/>
    </div>
    <div className="desk-actions">
      <button onClick={()=>change('Requests')}><Search/><span>Vehicle requests<small>{active ? active.vehicle+' · '+(active.status || 'Received') : 'Find a car outside the catalogue'}</small></span><ArrowUpRight/></button>
      <button onClick={()=>change('Inspections')}><CalendarCheck/><span>Inspections<small>{inspection ? inspection.date+' · '+inspection.area : 'View your inspection schedule'}</small></span><ArrowUpRight/></button>
        <button onClick={()=>change('Enquiries')}><MessagesSquare/><span>Enquiries<small>{activity?.enquiries?.[0] ? (activity.enquiries[0].resolvedAt?'Latest enquiry resolved':'Latest enquiry open') : 'View your messages to the dealership'}</small></span><ArrowUpRight/></button>
        <button onClick={()=>change('Support')}><Headphones/><span>Support<small>{activity?.support?.[0]?.status==='ANSWERED'?'The dealership has replied':'Ask for help or check a conversation'}</small></span><ArrowUpRight/></button>
    </div>
    <div className="desk-heading"><h2>{more || 'Explore vehicles'}</h2>
      {more ? <button onClick={()=>change(more)}>View all →</button> : <a href="/catalogue">Full catalogue →</a>}
    </div>
    <div className="desk-picks">{picks.slice(0,3).map(car=><a key={car.id} href={'/vehicles/'+car.id}>
      <img src={car.image} alt=""/>
      <div><strong>{car.year} {car.name}</strong><small>{car.managed?car.availability:"Sample vehicle"}</small><span>{formatPrice(car.price)} · {car.location}</span></div>
    </a>)}</div>
  </>
}
