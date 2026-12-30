import { useEffect, useState } from 'react'
import { ClipboardList, CalendarClock, Truck, Inbox, CarFront, Search } from 'lucide-react'
import { vehicles, formatPrice } from '../src/data/vehicles'
import './owner.css'
import logo from '../public/dennis-logo.webp'

const key = 'owner-samples-v1'
const day = 86400000
const date = value => new Date(value).toLocaleString('en-NG',{timeZone:'Africa/Lagos',dateStyle:'medium',timeStyle:'short'}) + ' WAT'
const seed = [
  ['DA-104','Orders',1,'Ada Okafor','Home delivery · Lekki, Lagos','New order'],
  ['DA-103','Orders',5,'Tunde Bello','Garage collection · Ibadan, Oyo','Preparing'],
  ['RS-022','Reservations',2,'Bisi Ojo','Returning customer · Previous purchase verified','Pending',14],
  ['RS-023','Reservations',4,'Emeka Obi','First purchase · Ineligible for a hold','Pending',7],
  ['IN-041','Inspections',3,'Amaka Eze','Lagos · Confirm the inspection time','New'],
  ['RQ-014','Requests',6,'Femi Ajayi','Find a new SUV in Lagos under ₦160m','New'],
  ['EN-019','Enquiries',4,'Emeka Obi','Confirm availability and vehicle documents','New'],
  ['SP-031','Support',1,'Ada Okafor','DA-104 · Check the delivery address','New']
].map(([ref,type,id,name,note,status,days]) => ({ref,type,id,name,note,status,days,eligible:ref==='RS-022'}))
const initial = {rows:seed,log:[]}
const lookup = id => vehicles.find(v=>v.id===id)
const done = ['Delivered','Collected','Declined','Expired','Released','Closed']
function actions(row) {
  if(done.includes(row.status)) return []
  if(row.type==='Reservations') {
    if(row.status==='Approved') return [['Release hold','Released']]
    return [...(row.eligible && row.days>=1 && row.days<=30 ? [['Approve hold','Approved']] : []),['Decline','Declined']]
  }
  if(row.type==='Orders') {
    const delivery = row.note.startsWith('Home')
    const route = ['New order','Confirmed','Preparing',...(delivery ? ['Out for delivery','Delivered'] : ['Ready for collection','Collected'])]
    const next = route[route.indexOf(row.status)+1]
    return [[{'Confirmed':'Confirm order','Preparing':'Start preparation','Out for delivery':'Dispatch','Ready for collection':'Mark ready'}[next] || 'Mark '+next.toLowerCase(),next]]
  }
  const stage = {Inspections:'Scheduled',Requests:'Sourcing',Enquiries:'Following up',Support:'Investigating'}[row.type]
  return row.status==='New' ? [[{Inspections:'Confirm appointment',Requests:'Start sourcing',Enquiries:'Start follow-up',Support:'Investigate'}[row.type],stage]] : [['Close case','Closed']]
}

export default function OwnerDashboard() {
  const [data,setData] = useState(()=>{
    try {return JSON.parse(sessionStorage.getItem(key)) || initial} catch {return initial}
  })
  const [tab,setTab] = useState('Inbox')
  const [query,setQuery] = useState('')
  const [notice,setNotice] = useState('')
  const [error,setError] = useState(false)
  const [now,tick] = useState(Date.now)
  useEffect(()=>{const timer=setInterval(()=>tick(Date.now()),10000);return ()=>clearInterval(timer)},[])
  useEffect(()=>{try {sessionStorage.setItem(key,JSON.stringify(data))} catch {setError(true)}},[data])
  const rows = data.rows.map(r=>r.status==='Approved' && r.until<=now ? {...r,status:'Expired'} : r)
  const open = rows.filter(r=>!done.includes(r.status))
  const queue = r => {
    if (r.type==='Orders') return ['New order','Confirmed'].includes(r.status) ? 'Orders' : 'Handovers'
    return ['Support','Enquiries','Requests'].includes(r.type) ? 'Inbox' : r.type
  }
  const groups = [
    ['Inbox',Inbox,'#135aba','#e0edff'],
    ['Inspections',CarFront,'#6c40ae','#eee6ff'],
    ['Reservations',CalendarClock,'#a23663','#fce1ee'],
    ['Orders',ClipboardList,'#087451','#d5f5e7'],
    ['Handovers',Truck,'#066580','#d2f3fa']
  ]
  const records = ['Inventory','Customers','Activity']
  const [,,accent,tint] = groups.find(([name])=>name===tab) || [null,null,'#1a5264','#def0f4']
  const [history,setHistory] = useState(false)
  function change(next) {setHistory(false);setTab(next);setQuery('');setNotice('')}
  function update(row,status,appointment) {
    const time=Date.now()
    const updated={...row,status}
    if(status==='Approved') updated.until=time+row.days*day
    if(appointment) {
      updated.appointment=Date.parse(appointment+':00+01:00')
      if(!(updated.appointment>time)) return setNotice('Choose a future appointment in Nigerian time.')
    }
    const event=row.ref+' · '+row.status+' → '+status+(status==='Preparing'?' · See Handovers':'')
    setData({rows:rows.map(r=>r.ref===row.ref ? updated : r),log:[{time,event},...data.log]})
    setNotice(event)
  }
  const matches = (...fields)=>fields.join(' ').toLowerCase().includes(query.trim().toLowerCase())
  const source = rows.filter(r=>queue(r)===tab && done.includes(r.status)===history)
  const results=source.filter(r=>matches(r.name,r.ref,r.note,r.status,r.type,lookup(r.id).name))
  const names=[...new Set(rows.map(r=>r.name))].filter(name=>matches(name,...rows.filter(r=>r.name===name).map(r=>r.ref)))
  const stock=vehicles.filter(v=>matches(v.name,v.location,v.condition,v.year))
  const log=data.log.filter(l=>matches(l.event))
  const count=({Customers:names,Inventory:stock,Activity:log}[tab] || results).length
  return <main className="staff" style={{'--accent':accent,'--tint':tint}}>
    <header className="staff-brand"><img src={logo} alt="Dennis Automobiles"/>
      <select aria-label="Records" value={records.includes(tab)?tab:''} onChange={e=>change(e.target.value)}>
        <option disabled value="">Records</option>{records.map(name=><option key={name}>{name}</option>)}
      </select>
    </header>
    <h1>Owner dashboard</h1>
    <p>Owner preview · Sample changes stay in this tab.</p>
    <details className="summary">
      <summary>Business overview</summary>
      <p>{vehicles.length} listings · {new Set(rows.map(r=>r.name)).size} customers · {open.length} open cases</p>
      <p>Open order value · {formatPrice(open.filter(r=>r.type==='Orders').reduce((sum,r)=>sum+lookup(r.id).price,0))}</p>
      <p>Completed handovers · {rows.filter(r=>['Delivered','Collected'].includes(r.status)).length}</p>
      <p>Sample figures only. Payments are unverified.</p>
    </details>
    <nav className="staff-steps" aria-label="Workflow">
      {groups.map(([name,Icon,ink,bg],i)=>
        <button key={name} style={{'--ink':ink,'--bg':bg}} aria-pressed={name===tab} onClick={()=>change(name)}>
          <Icon aria-hidden="true" size={21}/><span>0{i+1}</span><strong>{name}</strong><b>{open.filter(r=>queue(r)===name).length}</b>
        </button>)}
    </nav>
    <div className="staff-tools">
      <h2>{tab} · {count}</h2>
      {!records.includes(tab) && <button aria-pressed={history} onClick={()=>{setHistory(!history);setQuery('')}}>{history?'Back to open':'View closed'}</button>}
      <label><Search size={20}/><input aria-label={'Search '+tab} type="search" placeholder={tab==='Inventory'?'Vehicle, state or condition':tab==='Customers'?'Name or reference':tab==='Activity'?'Reference or status':'Customer, car or reference'} value={query} onChange={e=>setQuery(e.target.value)}/></label>
    </div>
    {error && <p role="alert">Storage unavailable. Refreshing will clear changes.</p>}
    <p role="status">{notice}</p>
    {history && <strong>Closed records</strong>}
    {!count && <p>{query?'No matching records.':'Nothing here yet.'}</p>}
    <div className="staff-grid">
      {tab==='Activity' ? log.map(l=><article key={l.time}><strong>{l.event}</strong><p>{date(l.time)}</p></article>) :
      tab==='Customers' ? names.map(name=><article key={name}><h3>{name}</h3>{rows.filter(r=>r.name===name).map(r=><button key={r.ref} onClick={()=>{change(queue(r));setHistory(done.includes(r.status));setQuery(r.ref)}}>{r.ref} · {r.status} →</button>)}</article>) :
      tab==='Inventory' ? stock.map(v=>{
        const linked=rows.find(r=>r.id===v.id && (r.type==='Orders'||r.status==='Approved'))
        return <article key={v.id}><h3>{v.year} {v.name}</h3><p>{v.condition} · {v.location}</p><strong>{formatPrice(v.price)}</strong>
          <p>{!linked?'Available':linked.status==='Approved'?'Reserved':done.includes(linked.status)?'Sold':'Order in progress'}</p></article>
      }) : results.map(r=>{
        const car=lookup(r.id)
        return <article key={r.ref}>
          <header><strong>{r.ref}{tab==='Inbox' && ' · '+r.type}</strong><span>{r.status}</span></header>
          <h3>{car.year} {car.name}</h3><p>{r.name}{['Orders','Handovers'].includes(tab) && ' · '+formatPrice(car.price)}</p><p>{r.note}</p>
          {r.days && <p>{r.days} days {r.status==='Approved' && '· Expires '+date(r.until)}</p>}
          {r.appointment && <p>{date(r.appointment)}</p>}
          {r.type==='Inspections' && r.status==='New' ?
            <form onSubmit={e=>{e.preventDefault();update(r,'Scheduled',e.currentTarget.slotTime.value)}}>
              <label>Appointment (WAT)<input type="datetime-local" name="slotTime" required/></label><button>Confirm appointment</button>
            </form> :
            <div>{actions(r).map(([label,status])=><button key={status} onClick={()=>update(r,status)}>{label}</button>)}</div>}
        </article>
      })}
    </div>
    {tab==='Activity' && <button onClick={()=>{if(confirm('Reset all sample changes in this tab?')){setData(initial);change('Inbox')}}}>Reset demo</button>}
  </main>
}
