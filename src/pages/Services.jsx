import SupportInbox from '../SupportInbox'
import {describe,wat} from '../fulfilment'
import {live,request,business,whatsapp} from '../inventory'
import { useEffect, useState } from 'react'
import { Bell, Headphones, UserRound, ArrowUpRight } from 'lucide-react'
import { customer } from './Access'
import { readOrders } from '../components/Order'
import { readReservations } from '../components/Reservation'
import { formatPrice, vehicles } from '../data/vehicles'
import './services.css'

const key = field => 'dashboard:' + customer().email + ':' + field
function read(field, fallback) {
  try { return JSON.parse(sessionStorage.getItem(key(field))) ?? fallback }
  catch { return fallback }
}
export const profile = () => live ? customer() : read('profile', {})
function save(field, data) {
  try { sessionStorage.setItem(key(field), JSON.stringify(data)); return true }
  catch { return false }
}

export function Profile({ onSave }) {
  const [message, setMessage] = useState('')
  const data = profile()
  const [busy,setBusy] = useState(false)
  async function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    if (!values.name.trim()) return setMessage('Enter a name.')
    if (live) {
      setBusy(true)
      try {
        const updated = await request('account/profile',values)
        Object.assign(customer(),updated)
        onSave(updated.name)
        setMessage('Profile saved to your account.')
      } catch (error) { setMessage(error.message) }
      finally { setBusy(false) }
      return
    }
    if (!save('profile', values)) return setMessage('Enable tab storage to save changes.')
    onSave(values.name)
    setMessage('Profile saved in this tab.')
  }
  return <form className="service-form" onSubmit={submit}>
    <p>{live?'Phone and delivery details are optional. Your account email stays the same.':'Use sample details for this preview. Your delivery state will be selected for new home deliveries.'}</p>
    <label>First name<input name="name" required maxLength={100} defaultValue={data.name || customer().name}/></label>
    <label>Account email<input readOnly value={customer().email}/></label>
    <label>Mobile number<input name="phone" type="tel" pattern="(0|[+]234)[789][0-9]{9}" placeholder="08012345678" defaultValue={data.phone}/></label>
    <label>Street and town<input name="address" maxLength={160} defaultValue={data.address}/></label>
    <label>Delivery state<select name="state" defaultValue={data.state || ''}><option value="">Choose a state</option><option>Lagos</option><option>Oyo</option><option>Ogun</option></select></label>
    <button disabled={busy} className="primary-btn">Save profile</button><p role="status">{message}</p>
  </form>
}

function events() {
  try {
    return [...readOrders().map(o => o.reference + ' · Demo order saved for ' + o.state),
      ...readReservations().map(r => r.reference + (r.cancelled ? ' · Reservation cancelled' : ' · Reservation awaiting approval'))]
  } catch { return null }
}

export function useNotificationState(section) {
  const [seen,setSeen] = useState(()=>live ? [] : read('seen',[]))
  const [activity,setActivity] = useState(undefined)
  useEffect(()=>{
    if (!live) return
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
  for (const e of activity.enquiries || []) add('Enquiries',e.id,e.resolvedAt || e.createdAt,e.resolvedAt?'Resolved':'Open')
  for (const e of activity.bookings || []) add('Inspections',e.id,e.cancelledAt || e.confirmedAt || e.createdAt,e.date+' · '+label(e.status))
  for (const e of activity.updates || []) rows.push({section:'Orders',id:e.saleId,date:e.createdAt,text:e.sale.title+' · '+describe(e),key:'order-'+e.id,read:e.readAt})
  for (const e of activity.orders || []) {
    if (!e.events?.length || !activity.updates) add('Orders',e.id,e.updatedAt,e.title+' · '+label(e.status))
  }
  for (const e of activity.holds || []) add('Reservations',e.id,e.updatedAt,e.title+' · '+label(e.status))
  for (const e of activity.requests || []) add('Requests',e.id,e.updatedAt,e.vehicle+' · '+label(e.status))
  return rows.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))
}

export function Services({ section, change, panel=false, notifications }) {
  const [seen, setSeen,activity] = notifications
  const incomplete=activity && Object.values(activity).some(value=>!value)
  const rows=live ? activity && updatesFor(activity) : events()?.map(text=>({text,key:text}))
  const isNew=item=>!item.read && !seen.includes(item.key)
  const unread = rows?.filter(isNew).length
  const [error, setError] = useState('')
  async function markRead() {
    try {
      const ids=activity?.updates?.filter(e=>!e.readAt).map(e=>e.id)

      const keys=rows.map(item=>item.key)
      if (live) {
        const pending=rows.filter(item=>isNew(item) && !item.key.startsWith('order-')).map(item=>item.key)
        for (let i=0;i<Math.max(1,pending.length);i+=100)
          await request('account/updates',{ids:i ? [] : ids || [],keys:pending.slice(i,i+100)})
      } else if (!save('seen',keys)) throw Error()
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
        rows.map(item=>live ? <button key={item.key} className={'update-row'+(isNew(item)?' unread':'')} onClick={()=>change(item.section)}>
          <strong>{isNew(item)?'New · ':''}{item.section==='Requests'?'Vehicle requests':item.section}<ArrowUpRight size={17}/></strong>
          <span>{item.text}</span><small>{wat(item.date)} · {item.id.slice(0,10).toUpperCase()}</small>
        </button> : <p key={item.key}>{isNew(item) && <strong>New · </strong>}{item.text}</p>)}
      <span role="status">{error}</span>
    </section>}
  </>
}

export function Support() {
  const phone = whatsapp()
  const email = business?.email || import.meta.env.VITE_DEALERSHIP_EMAIL || (live?'paulexdavid15@gmail.com':null)
  const [text,setText] = useState('Hello Dennis Automobiles, I need help with ')
  const [status,setStatus] = useState('')
  if (live) return <>
    <div className="business-contact">
      <a href={'mailto:'+email}>{email}</a>
      {business?.phone && <a href={'tel:'+business.phone}>{business.phone}</a>}
      {phone && <a href={'https://wa.me/'+phone}>WhatsApp</a>}
      {business?.address && <span>{business.address}</span>}
      {business?.hours && <span>{business.hours} (WAT)</span>}
    </div>
    <SupportInbox/>
  </>
  return <div className="service-form">
    <label>Message to the dealership<textarea rows={4} value={text} onChange={e=>setText(e.target.value)}/></label>
    <p>Include your reference if you have one. Leave out payment details.</p>
    {phone && <a className="primary-btn" href={'https://wa.me/'+phone+'?text='+encodeURIComponent(text)}>Open WhatsApp</a>}
    {email && <a className="text-link" href={'mailto:'+email+'?subject=Customer%20support&body='+encodeURIComponent(text)}>Open email</a>}
    {!phone && !email && <p>Direct contact is awaiting dealership verification. You can copy your draft.</p>}
    <button className="collection-option" onClick={async()=>{try {await navigator.clipboard.writeText(text); setStatus('Copied')} catch {setStatus('Select the message to copy it manually.')}}}>Copy message</button>
    <span role="status">{status}</span>
  </div>
}

export function Tracking({order}) {
  const car = vehicles.find(v=>v.id===order.id)
  const delivery = order.method === 'Home delivery'
  const steps = ['Order saved', 'Dealership confirmation', 'Vehicle preparation', ...(delivery ? ['Out for delivery','Delivered'] : ['Ready for collection','Collected'])]
  function documentLink(receipt) {
    const title = receipt ? 'Sample receipt' : 'Order confirmation'
    const lines = ['DENNIS AUTOMOBILES',title,'DEMO ONLY — No payment received. No binding sale.',order.reference,car && car.year+' '+car.name,order.method+' · '+order.state,'Listed price '+formatPrice(order.price),'Amount paid ₦0']
    return <a className="text-link" download={order.reference+(receipt?'-sample-receipt.txt':'-confirmation.txt')} href={'data:text/plain;charset=utf-8,'+encodeURIComponent(lines.join('\n'))}>Download {title.toLowerCase()} ↓</a>
  }
  return <details className="service-detail"><summary>Track order &amp; downloads</summary>
    <ol>{steps.map((step,i)=><li key={step}>{i===0 ? <strong>{step} · Demo</strong> : step+' · Pending'}</li>)}</ol>
    {documentLink(false)}{documentLink(true)}
  </details>
}

export function Countdown() {
  const [now,setNow] = useState(Date.now)
  const [end] = useState(()=> {
    const expiry = read('sampleExpiry',null) || Date.now()+7*86400000
    save('sampleExpiry',expiry)
    return expiry
  })
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(timer)},[])
  const seconds = Math.max(0,Math.ceil((end-now)/1000))
  return <aside className="service-form">
    <strong>Sample approved hold · 7 days</strong>
    <h3>{seconds ? Math.floor(seconds/86400)+'d '+Math.floor(seconds/3600)%24+'h '+Math.floor(seconds/60)%60+'m '+seconds%60+'s remaining' : 'Expired'}</h3>
    <p>Sample expiry · {new Date(end).toLocaleString('en-NG',{timeZone:'Africa/Lagos'})} WAT. Your own countdown starts only after approval.</p>
  </aside>
}
