import Unread from '../src/components/Unread'
import {Invite,Claim} from './Handover'
import ReferenceCard from './ReferenceCard'
import {LayoutDashboard,CarFront,ShoppingBag,Users,Settings,CalendarDays,MessagesSquare,History,Search,Headphones,ClipboardCheck,Bookmark,LogOut,ArrowUpRight,ShieldCheck,ChevronRight,Plus} from 'lucide-react'
import {ownerRequest,useOwnerSession} from './useOwnerSession'
import SupportInbox from '../src/SupportInbox'
import BusinessSettings from './BusinessSettings'
import BusinessOverview from './BusinessOverview'
import SalesQueue from '../src/SalesQueue'
import Customers from './Customers'
import WorkQueue from '../src/WorkQueue'
import { useEffect,useState } from 'react'
import ListingEditor,{blank} from './ListingEditor'
import { formatPrice, listings } from '../src/data/vehicles'
import './owner.css'
import logo from '../public/dennis-logo.webp'

const sections = {overview:'Business overview',inventory:'Vehicle inventory',orders:'Orders',reservations:'Reservations',customers:'Customers',enquiries:'Enquiries',inspections:'Inspections','vehicle-requests':'Vehicle sourcing',support:'Support',business:'Business settings',activity:'Activity log'}
const groups=[
  ['Dealership',['overview','inventory']],
  ['Sales',['orders','reservations']],
  ['Customers',['customers','enquiries','inspections','vehicle-requests','support']],
  ['Management',['business','activity']]
]
const icons={overview:LayoutDashboard,inventory:CarFront,orders:ShoppingBag,reservations:Bookmark,customers:Users,enquiries:MessagesSquare,inspections:ClipboardCheck,'vehicle-requests':Search,support:Headphones,business:Settings,activity:History}
const hints={
  overview:'Stock, sales and customer activity across the dealership.',
  inventory:'Prepare private drafts and publish vehicles with all six photos.',
  orders:'Review orders, arrange collection and track deliveries.',
  reservations:'Approve holds and keep track of expiry dates.',
  customers:'Review customer accounts and previous purchases.',
  enquiries:'Reply to buyers and close conversations once their questions are answered.',
  inspections:'Review viewing requests and confirm appointments in West Africa Time.',
  'vehicle-requests':'Review buyer preferences, schedule follow-ups and propose matching vehicles.',
  support:'Follow up on customer questions and resolve support requests.',
  business:'Manage the contact details customers see on the website.',
  activity:'Review changes made by the owner, starting with the most recent.'
}
function OwnerNavigation({section,select}) {
  return <nav className="rail" aria-label="Owner dashboard">
    <div className="brand"><img src={logo} alt="Dennis Automobiles"/></div>
    {groups.map(([name,keys])=><div key={name}>
      <small>{name}</small>
      {keys.map(key=>{
        const Icon=icons[key]
        return <button key={key} aria-current={key===section?'page':undefined} onClick={()=>select(key)}>
          <Icon size={18}/>{key==="overview"?"Overview":sections[key]}{key===section && <ChevronRight size={15}/>}
        </button>
      })}
    </div>)}
    <a href="https://dennisautomobiles.vercel.app/" target="_blank" rel="noopener noreferrer">View storefront <ArrowUpRight size={16}/></a>
  </nav>
}
const path = 'catalogue/owner'
export default function Inventory() {
  const {state,changed}=useOwnerSession()
  const [claim,setClaim]=useState(false)
  if (claim && state==="signed-out") return <Claim back={()=>setClaim(false)}/>
  if (state==='checking') return <main className="staff" role="status">Checking owner session…</main>
  if (state==='offline') return <main className="staff">Unable to verify your session. <button onClick={()=>location.reload()}>Retry</button></main>
  return <Workspace accept={()=>setClaim(true)} key={state} session={state==='signed-in'} changed={changed}/>
}

function Workspace({session,changed,accept}) {
  const [section,setSection]=useState(()=>Object.hasOwn(sections,location.hash.slice(1))?location.hash.slice(1):'overview')
  function select(key) {
    window.history.replaceState(null,'','#'+key)
    setSection(key)
    setNotice('')
    setError('')
    window.scrollTo(0,0)
  }
  const [rows,setRows] = useState(null)
  const [notice,setNotice]=useState('')
  const [editing,edit] = useState(null)
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  async function api(...args) {
    try {return await ownerRequest(...args)}
    catch(e) {
      if (session && e.status===401) changed(false)
      throw e
    }
  }
  async function run(task) {
    setNotice('')
    setError('')
    setBusy(true)
    try { await task() }
    catch(e) { setError(e.message) }
    finally { setBusy(false) }
  }
  const [removed,showRemoved]=useState(false)
  const [hiddenSamples,setHiddenSamples]=useState([])
  const reload = async ()=>{
    const result=await api(path)
    setRows(result.items)
    setHiddenSamples(result.hiddenSamples || [])
  }
  function manageSample(id,hidden) {
    const label=id==='all'?'all built-in listings':listings.find(car=>car.id===id).name
    if (!confirm((hidden?'Remove '+label+' from':'Restore '+label+' to')+' the customer website? Your uploaded vehicles will stay unchanged.')) return
    run(async ()=>{
      const result=await api(path+'/samples','PATCH',{id,hidden})
      setHiddenSamples(result.hiddenSamples)
      setNotice('Inventory updated. Open catalogue pages refresh within a minute.')
    })
  }
  useEffect(()=>{
    if (session && ['inventory','inspections','enquiries','vehicle-requests'].includes(section)) run(reload)
  },[session,section])
  function editReference(car) {
    const draft=rows.find(row=>row.replaceSample===car.id)
    if (draft) return edit(draft)
    const {year,price,condition,type,transmission,fuel,location,featured,description}=car
    const make=car.name.startsWith('Range Rover ')?'Range Rover':car.name.split(' ')[0]
    edit({...blank(),replaceSample:car.id,make,model:car.name.slice(make.length+1),
      year,price,condition,type,transmission,fuel,location,featured,description})
  }
  async function save(item) {
    const {id,image,managed,availability,name,...data} = item
    data.views = data.views.map(view=>view.startsWith('data:')?view:view?'keep':'')
    await api(id?path+'/'+id:path,id?'PUT':'POST',data)
    showRemoved(false)
    edit(null)
    await run(reload)
    setNotice(data.make+' '+data.model+(data.hidden?' saved as a private draft.':' published with all six photos. Open catalogue pages refresh within a minute.'))
  }
  const Icon=icons[section]
  const group=groups.find(([,keys])=>keys.includes(section))[0]
  return <main className={'staff '+(session?'console':'entry')} data-page={section}>
    {session && <OwnerNavigation section={section} select={select}/>}
    <div className="workspace">
    {session && <header className="mast">
      <span><ShieldCheck size={18}/>Owner workspace <ChevronRight size={14}/>{group}</span>
      <time><CalendarDays size={16}/>{new Date().toLocaleDateString('en-NG',{timeZone:'Africa/Lagos',weekday:'short',day:'numeric',month:'short',year:'numeric'})}</time>
      {session && <button disabled={busy} onClick={()=>run(async ()=>{
        await api('auth/logout','POST',{})
        select('overview')
        changed(false)
      })}>Sign out</button>}
    </header>}
    {!session ? <form className="owner-login" onSubmit={e=>{
      e.preventDefault()
      const data = Object.fromEntries(new FormData(e.currentTarget))
      run(async ()=>{await api('auth/owner/login','POST',data);changed(true)})
    }}>
      <img src={logo} alt="Dennis Automobiles"/>
      <h1>Owner sign in</h1>
      <p>Use your owner account and authenticator code.</p>
      {error && <p role="alert">{error}</p>}
      <label>Email<input required name="email" type="email" autoComplete="username"/></label>
      <label>Password<input required name="password" type="password" autoComplete="current-password"/></label>
      <label>Authenticator code<input required name="otp" inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code"/></label>
      <button disabled={busy} className="save-listing">Sign in</button>
      <button type="button" disabled={busy} onClick={accept}>Accept handover</button>
    </form> : <>
      <Unread owner api={ownerRequest} section={section} change={select}>
      <label className="jump">Go to section<select value={section} onChange={e=>select(e.target.value)}>
        {groups.map(([name,keys])=><optgroup key={name} label={name}>{keys.map(key=><option key={key} value={key}>{sections[key]}</option>)}</optgroup>)}
      </select></label>
      <div className="page-heading"><div><h1>{sections[section]}</h1><p>{hints[section]}</p></div>
        {section==='overview' && <button className="save-listing" onClick={()=>select('inventory')}><CarFront size={18}/>Manage stock</button>}
      </div>
      {error && <p role="alert">{error}</p>}
      {section==='business' ? <><BusinessSettings api={api}/><Invite api={api}/></> :
       ['activity','support'].includes(section) ? <SupportInbox key={section} owner api={api} activity={section==='activity'}/> :
       section==='overview' ? <BusinessOverview api={api} select={select}/> : ['orders','reservations'].includes(section) ? <SalesQueue key={section} kind={section} api={api} owner/> : section==='customers' ? <Customers api={api}/> : section!=='inventory' ? <WorkQueue key={section} path={section} cars={rows} api={api} owner/> : <>
      {notice && <p role="status">{notice}</p>}
      <div className="owner-shortcuts">
        <button className="save-listing" disabled={busy || !rows} onClick={()=>{setNotice('');edit(blank())}}><Plus size={16}/>Add vehicle</button>
        <button disabled={busy} onClick={()=>run(reload)}>Refresh</button>
        <a href="https://dennisautomobiles.vercel.app/" target="_blank" rel="noopener noreferrer">View customer website ↗</a>
        {rows && <button disabled={busy} aria-pressed={removed} onClick={()=>showRemoved(!removed)}>{removed?'Back to inventory':'Removed ('+hiddenSamples.length+')'}</button>}
        {rows && (removed ? <button disabled={busy || !hiddenSamples.length} onClick={()=>manageSample('all',false)}>Restore all built-in listings</button> :
          hiddenSamples.length<listings.length && <button disabled={busy} onClick={()=>manageSample('all',true)}>Remove all built-in listings</button>)}
      </div>
      {rows && (removed ? !hiddenSamples.length : !rows.length && hiddenSamples.length===listings.length) &&
        <div className="vacant"><Icon/><h2>{removed?'No removed built-in listings':'No vehicles yet'}</h2></div>}
      <div className="managed-grid">{!removed && rows?.map(car=><article key={car.id}>
        {car.image && <img className="stock-photo" alt={car.name} src={car.image}/>}
        <h3>{car.year} {car.name}</h3>
        <p>{formatPrice(car.price)} · {car.town}, {car.location}</p>
        <p>{car.hidden?'Hidden draft':car.status}{car.featured?' · Featured':''} · {car.views.filter(Boolean).length}/6 photos</p>
        <div className="owner-shortcuts">
          <button disabled={busy} onClick={()=>{setNotice('');edit(car)}}>Edit vehicle</button>
          <button disabled={busy} onClick={()=>{
            if (confirm('Archive '+car.name+' and remove it from the catalogue?')) run(async ()=>{
              await api(path+'/'+car.id,'DELETE',undefined,car.version)
              await reload()
            })
          }}>Remove</button>
        </div>
      </article>)}
      {rows && listings.filter(car=>hiddenSamples.includes(car.id)===removed).map(car=>
        <ReferenceCard key={car.id} car={car} hidden={removed} busy={busy} manage={manageSample} edit={editReference}/>)}</div>
      {editing && <ListingEditor car={editing} save={save} close={()=>edit(null)}/>}
      </>}
      </Unread>
    </>}
    </div>
  </main>
}
