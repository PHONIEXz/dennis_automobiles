import {LayoutDashboard,CarFront,ShoppingBag,Users,Settings} from 'lucide-react'
import {ownerRequest,useOwnerSession} from './useOwnerSession'
import SupportInbox from '../src/SupportInbox'
import BusinessSettings from './BusinessSettings'
import BusinessOverview from './BusinessOverview'
import SalesQueue from '../src/SalesQueue'
import Customers from './Customers'
import WorkQueue from '../src/WorkQueue'
import { useEffect,useState } from 'react'
import ListingEditor,{blank} from './ListingEditor'
import { formatPrice } from '../src/data/vehicles'
import './owner.css'
import logo from '../public/dennis-logo.webp'

const sections = {overview:'Business overview',inventory:'Vehicle inventory',orders:'Orders',reservations:'Reservations',customers:'Customers',enquiries:'Enquiries',inspections:'Inspections','vehicle-requests':'Vehicle sourcing',support:'Support',business:'Business settings',activity:'Activity log'}
const groups=[
  ['Overview',LayoutDashboard,['overview']],
  ['Inventory',CarFront,['inventory']],
  ['Sales',ShoppingBag,['orders','reservations']],
  ['Customers',Users,['customers','enquiries','inspections','vehicle-requests','support']],
  ['Management',Settings,['business','activity']]
]

function OwnerNavigation({section,select}) {
  const [label,,links]=groups.find(([, ,keys])=>keys.includes(section))
  return <nav className="owner-strip" aria-label="Owner dashboard">
    <div className="owner-tabs">{groups.map(([name,Icon,keys])=>
      <button key={name} aria-pressed={label===name} onClick={()=>select(keys[0])}>
        <Icon size={18} aria-hidden="true"/>{name}
      </button>)}</div>
    {links.length>1 && <div className="owner-links">{links.map(key=>
      <button key={key} aria-current={key===section?'page':undefined} onClick={()=>select(key)}>{sections[key]}</button>
    )}</div>}
    <label className="owner-picker">Go to section
      <select value={section} onChange={event=>select(event.target.value)}>
        {groups.map(([name,,keys])=><optgroup key={name} label={name}>
          {keys.map(key=><option key={key} value={key}>{sections[key]}</option>)}
        </optgroup>)}
      </select>
    </label>
  </nav>
}
const path = 'catalogue/owner'
export default function Inventory() {
  const {state,changed}=useOwnerSession()
  if (state==='checking') return <main className="staff" role="status">Checking owner session…</main>
  if (state==='offline') return <main className="staff">Unable to verify your session. <button onClick={()=>location.reload()}>Retry</button></main>
  return <Workspace key={state} session={state==='signed-in'} changed={changed}/>
}

function Workspace({session,changed}) {
  const [section,setSection]=useState(()=>Object.hasOwn(sections,location.hash.slice(1))?location.hash.slice(1):'overview')
  function select(key) {
    window.history.replaceState(null,'','#'+key)
    setSection(key)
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
  const reload = async ()=>setRows((await api(path)).items)
  useEffect(()=>{
    if (session && ['inventory','inspections','enquiries','vehicle-requests'].includes(section)) run(reload)
  },[session,section])
  async function save(item) {
    const {id,image,managed,availability,name,...data} = item
    data.views = data.views.map(view=>view.startsWith('data:')?view:view?'keep':'')
    await api(id?path+'/'+id:path,id?'PUT':'POST',data)
    edit(null)
    await run(reload)
    setNotice(data.make+' '+data.model+(data.hidden?' saved as a private draft.':' published with all six photos. Open catalogue pages refresh within a minute.'))
  }
  return <main className="staff">
    <header><img src={logo} alt="Dennis Automobiles"/>
      {session && <button disabled={busy} onClick={()=>run(async ()=>{
        await api('auth/logout','POST',{})
        select('overview')
        changed(false)
      })}>Sign out</button>}
    </header>
    {error && <p role="alert">{error}</p>}
    {!session ? <form className="owner-login" onSubmit={e=>{
      e.preventDefault()
      const data = Object.fromEntries(new FormData(e.currentTarget))
      run(async ()=>{await api('auth/owner/login','POST',data);changed(true)})
    }}>
      <h1>Owner sign in</h1>
      <label>Email<input required name="email" type="email" autoComplete="username"/></label>
      <label>Password<input required name="password" type="password" autoComplete="current-password"/></label>
      <label>Authenticator code<input required name="otp" inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code"/></label>
      <button disabled={busy} className="save-listing">Sign in</button>
    </form> : <>
      <OwnerNavigation section={section} select={select}/>
      <h1>{sections[section]}</h1>
      {section==='business' ? <BusinessSettings api={api}/> :
       ['activity','support'].includes(section) ? <SupportInbox key={section} owner api={api} activity={section==='activity'}/> :
       section==='overview' ? <BusinessOverview api={api} select={select}/> : ['orders','reservations'].includes(section) ? <SalesQueue key={section} kind={section} api={api} owner/> : section==='customers' ? <Customers api={api}/> : section!=='inventory' ? <WorkQueue key={section} path={section} cars={rows} api={api} owner/> : <>
      <p role="status">{notice || "Save hidden drafts or publish with six photos."}</p>
      <div className="owner-shortcuts">
        <button className="save-listing" disabled={busy || !rows} onClick={()=>{setNotice('');edit(blank())}}>Add vehicle</button>
        <button disabled={busy} onClick={()=>run(reload)}>Refresh</button>
        <a href="https://dennisautomobiles.vercel.app/" target="_blank" rel="noopener noreferrer">View customer website ↗</a>
      </div>
      {rows?.length===0 && <p>No vehicles yet. Add your first listing above.</p>}
      <div className="managed-grid">{rows?.map(car=><article key={car.id}>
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
      </article>)}</div>
      {editing && <ListingEditor managed car={editing} save={save} close={()=>edit(null)}/>}
      </>}
    </>}
  </main>
}
