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
const path = 'catalogue/owner'
export default function Inventory() {
  const [section,select] = useState("overview")
  const [session,setSession] = useState(null)
  const [rows,setRows] = useState(null)
  const [editing,edit] = useState(null)
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  function clear() {
    select("overview")
    setSession(null)
    setRows(null)
    edit(null)
  }
  useEffect(()=>{
    if (!session) return
    const timer = setTimeout(clear,Math.max(0,Date.parse(session.expiresAt)-Date.now()))
    return ()=>clearTimeout(timer)
  },[session])
  async function api(route,method='GET',data,version) {
    const headers = {'Content-Type':'application/json'}
    if (session) headers.Authorization='Bearer '+session.token
    if (version) headers['If-Match']=version
    const response = await fetch('/api/v1/'+route,{headers,method,body:JSON.stringify(data)})
    if (response.status===401) clear()
    if (response.status===204) return
    const result = await response.json()
    if (!response.ok) throw Error(result.error || 'Please retry.')
    return result
  }
  async function run(task) {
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
  }
  return <main className="staff">
    <header><img src={logo} alt="Dennis Automobiles"/>
      {session && <button disabled={busy} onClick={()=>run(async ()=>{
        try { await api('auth/logout','POST',{}) } finally { clear() }
      })}>Sign out</button>}
    </header>
    {error && <p role="alert">{error}</p>}
    {!session ? <form className="owner-login" onSubmit={e=>{
      e.preventDefault()
      const data = Object.fromEntries(new FormData(e.currentTarget))
      run(async ()=>setSession(await api('auth/owner/login','POST',data)))
    }}>
      <h1>Owner sign in</h1>
      <label>Email<input required name="email" type="email" autoComplete="username"/></label>
      <label>Password<input required name="password" type="password" autoComplete="current-password"/></label>
      <label>Authenticator code<input required name="otp" inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code"/></label>
      <button disabled={busy} className="save-listing">Sign in</button>
    </form> : <>
      <nav className="work-nav">{Object.entries(sections).map(([key,label])=>
        <button key={key} aria-pressed={section===key} onClick={()=>select(key)}>{label}</button>)}</nav>
      <h1>{sections[section]}</h1>
      {section==='business' ? <BusinessSettings api={api}/> :
       ['activity','support'].includes(section) ? <SupportInbox key={section} owner api={api} activity={section==='activity'}/> :
       section==='overview' ? <BusinessOverview api={api} select={select}/> : ['orders','reservations'].includes(section) ? <SalesQueue key={section} kind={section} api={api} owner/> : section==='customers' ? <Customers api={api}/> : section!=='inventory' ? <WorkQueue key={section} path={section} cars={rows} api={api} owner/> : <>
      <p>Save hidden drafts or publish with six photos. Sign in again after 15 minutes.</p>
      <div className="owner-shortcuts">
        <button className="save-listing" disabled={busy || !rows} onClick={()=>edit(blank())}>Add vehicle</button>
        <button disabled={busy} onClick={()=>run(reload)}>Refresh</button>
        <button disabled={busy || !rows} onClick={()=>run(async ()=>{
          const tab = window.open('about:blank','_blank')
          if (!tab) throw Error('Allow pop-ups to open the private customer demo.')
          tab.opener = null
          try {
            await api('auth/demo','POST',{})
            tab.location.replace('/customer')
          } catch (error) {
            tab.close()
            throw error
          }
        })}>Open customer demo</button>
      </div>
      {rows?.length===0 && <p>No vehicles yet. Add your first listing above.</p>}
      <div className="managed-grid">{rows?.map(car=><article key={car.id}>
        {car.image && <img className="stock-photo" alt={car.name} src={car.image}/>}
        <h3>{car.year} {car.name}</h3>
        <p>{formatPrice(car.price)} · {car.town}, {car.location}</p>
        <p>{car.hidden?'Hidden draft':car.status}{car.featured?' · Featured':''} · {car.views.filter(Boolean).length}/6 photos</p>
        <div className="owner-shortcuts">
          <button disabled={busy} onClick={()=>edit(car)}>Edit vehicle</button>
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
