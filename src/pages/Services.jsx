import SupportInbox from '../SupportInbox'
import {describe,wat} from '../fulfilment'
import {request,business,whatsapp} from '../inventory'
import { useEffect, useState } from 'react'
import { Bell, Headphones, UserRound, ArrowUpRight } from 'lucide-react'
import { customer } from './Access'
import './services.css'

export const profile = customer
export function Profile({ onSave }) {
  const [message, setMessage] = useState('')
  const data = profile()
  const [busy,setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    if (!values.name.trim()) return setMessage('Enter a name.')
    setBusy(true)
    try {
      const updated = await request('account/profile',values)
      Object.assign(customer(),updated)
      onSave(updated.name)
      setMessage('Profile saved to your account.')
    } catch (error) { setMessage(error.message) }
    finally { setBusy(false) }
  }
  return <form className="service-form" onSubmit={submit}>
    <p>Phone and delivery details are optional. Your account email stays the same.</p>
    <label>First name<input name="name" required maxLength={100} defaultValue={data.name || customer().name}/></label>
    <label>Account email<input readOnly value={customer().email}/></label>
    <label>Mobile number<input name="phone" type="tel" pattern="(0|[+]234)[789][0-9]{9}" placeholder="08012345678" defaultValue={data.phone}/></label>
    <label>Street and town<input name="address" maxLength={160} defaultValue={data.address}/></label>
    <label>Delivery state<select name="state" defaultValue={data.state || ''}><option value="">Choose a state</option><option>Lagos</option><option>Oyo</option><option>Ogun</option></select></label>
    <button disabled={busy} className="primary-btn">Save profile</button><p role="status">{message}</p>
  </form>
}

export function useNotificationState(section) {
  const [seen,setSeen] = useState([])
  const [activity,setActivity] = useState(undefined)
  useEffect(()=>{
    let active = true
    let loading=false
    async function refresh() {
      if (document.hidden || loading) return
      loading=true
      const paths={enquiries:'enquiries',bookings:'inspections',requests:'vehicle-requests',orders:'orders',
        holds:'reservations',updates:'account/updates',support:'support/updates'}
      const results=await Promise.all(Object.entries(paths).map(async ([key,path])=>{
        try {
          const data=await request(path)
          if (active && key==='updates') setSeen(data.seen || [])
          return [key,data.items]
        }
        catch {return [key,null]}
      }))
      loading=false
      if (active) setActivity(Object.fromEntries(results))
    }
    refresh()
    const timer=setInterval(refresh,60000)
    window.addEventListener('focus',refresh)
    return ()=>{active=false;clearInterval(timer);window.removeEventListener('focus',refresh)}
  },[section])
  return [seen,setSeen,activity]
}

function updatesFor(activity) {
  const rows=[]
  const label=status=>status[0]+status.slice(1).toLowerCase().replaceAll('_',' ')
  function add(section,id,date,text,version=date) {
    rows.push({section,id,date,text,key:[section,id,version].join('-')})
  }
  for (const e of activity.support || []) add('Support',e.id,e.updatedAt,e.status==='OPEN'?'Awaiting dealership':label(e.status),e.version)
  for (const e of activity.enquiries || []) add('Enquiries',e.id,e.updatedAt || e.resolvedAt || e.createdAt,e.resolvedAt?'Resolved':e.replies?.at(-1)?.author==='Dealership'?'Dealership replied':'Open',e.version || e.resolvedAt || e.createdAt)
  for (const e of activity.bookings || []) add('Inspections',e.id,e.cancelledAt || e.confirmedAt || e.createdAt,e.date+' · '+label(e.status))
  for (const e of activity.updates || []) rows.push({section:'Orders',id:e.saleId,date:e.createdAt,text:e.sale.title+' · '+describe(e),key:'order-'+e.id,read:e.readAt})
  for (const e of activity.orders || []) {
    const reply=e.messages?.[0]
    if (reply?.author==='Dealership') add('Orders',e.id,reply.createdAt,e.title+' · Dealership replied','message-'+reply.id)
    if ((!e.events?.length || !activity.updates) && (!reply || e.status!=='PENDING')) add('Orders',e.id,e.updatedAt,e.title+' · '+label(e.status))
  }
  for (const e of activity.holds || []) add('Reservations',e.id,e.updatedAt,e.title+' · '+label(e.status))
  for (const e of activity.requests || []) add('Requests',e.id,e.updatedAt,e.vehicle+' · '+label(e.status))
  return rows.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))
}

export function Services({ section, change, panel=false, notifications }) {
  const [seen, setSeen,activity] = notifications
  const incomplete=activity && Object.values(activity).some(value=>!value)
  const rows=activity && updatesFor(activity)
  const isNew=item=>!item.read && !seen.includes(item.key)
  const unread = rows?.filter(isNew).length
  const [error, setError] = useState('')
  async function markRead() {
    try {
      const ids=activity?.updates?.filter(e=>!e.readAt).map(e=>e.id)

      const keys=rows.map(item=>item.key)
      const pending=rows.filter(item=>isNew(item) && !item.key.startsWith('order-')).map(item=>item.key)
      for (let i=0;i<Math.max(1,pending.length);i+=100)
        await request('account/updates',{ids:i ? [] : ids || [],keys:pending.slice(i,i+100)})
      setSeen(keys)
      setError('')
    } catch { setError('Unable to save read status.') }
  }
  return <>
    {!panel && <nav className="service-nav" aria-label="Customer services">
      <button aria-pressed={section==='Notifications'} onClick={() => change('Notifications')}><Bell/>Notifications {unread > 0 && '(' + unread + ')'}</button>
      <button aria-pressed={section==='Profile'} onClick={() => change('Profile')}><UserRound/>Profile</button>
      <button aria-pressed={section==='Support'} onClick={() => change('Support')}><Headphones/>Support</button>
    </nav>}
    {panel && section === 'Notifications' && <section className="desk-alerts">
      {incomplete && <p role="alert">Some updates are unavailable. Refresh to try again.</p>}
      {unread>0 && <button className="primary-btn" onClick={markRead}>Mark all as read</button>}
      {rows===undefined ? <p>Loading activity…</p> : !rows ? <p>Unable to read activity.</p> : !rows.length ?
        !incomplete && <p>Order, reservation and service updates will appear here.</p> :
        rows.map(item=><button key={item.key} className={'update-row'+(isNew(item)?' unread':'')} onClick={()=>change(item.section)}>
          <strong>{isNew(item)?'New · ':''}{item.section==='Requests'?'Vehicle requests':item.section}<ArrowUpRight size={17}/></strong>
          <span>{item.text}</span><small>{wat(item.date)} · {item.id.slice(0,10).toUpperCase()}</small>
        </button>)}
      <span role="status">{error}</span>
    </section>}
  </>
}

export function Support() {
  const phone = whatsapp()
  const email = business?.email
  return <>
    <div className="business-contact">
      {email && <a href={'mailto:'+email}>{email}</a>}
      {business?.phone && <a href={'tel:'+business.phone}>{business.phone}</a>}
      {phone && <a href={'https://wa.me/'+phone}>WhatsApp</a>}
      {business?.address && <span>{business.address}</span>}
      {business?.hours && <span>{business.hours} (WAT)</span>}
    </div>
    <SupportInbox/>
  </>
}
