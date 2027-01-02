import {ThreadBadge,useMessageRefresh} from './components/Unread'
import {Bubble,Composer} from './components/Messages'
import { useEffect, useState } from 'react'
import { formatPrice } from './data/vehicles'
import './work.css'

const date = value=>new Date(value).toLocaleString('en-NG',{timeZone:'Africa/Lagos',dateStyle:'medium',timeStyle:'short'})+' WAT'
const join = (...parts)=>parts.filter(Boolean).join(' · ')
const title = car=>join(car.year+' '+car.make+' '+car.model,car.state,formatPrice(Number(car.priceNaira)))

export default function WorkQueue({path,api,cars,owner=false,booking}) {
  const [result,setResult] = useState(null)
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [filter,setFilter] = useState('')
  const page = result?.page || 1
  const statuses = path==='enquiries' ? ['open','resolved'] :
    path==='vehicle-requests' ? ['RECEIVED','SOURCING','MATCHED','CLOSED'] : ['REQUESTED','CONFIRMED','CANCELLED']
  async function run(task) {
    setError('')
    setNotice('')
    setBusy(true)
    try { await task() }
    catch(e) { setError(e.message) }
    finally { setBusy(false) }
  }
  async function load(number=page,status=filter) {
    const response = await api(path+'?page='+number+(status?'&status='+status:''))
    setResult(response)
    setFilter(status)
  }
  useMessageRefresh(path,()=>run(()=>load(1,'')))
  useEffect(()=>{run(()=>load(1))},[path])
  return <section className="work" aria-busy={busy}>
    <div className="owner-shortcuts">
      {statuses.length>0 && <select aria-label="Filter by status" value={filter} disabled={busy}
        onChange={e=>run(()=>load(1,e.target.value))}>
        <option value="">All statuses</option>
        {statuses.map(s=><option key={s} value={s}>{s.toLowerCase()}</option>)}
      </select>}
      <button disabled={busy} onClick={()=>run(()=>load())}>Refresh</button>
      {!owner && path==='vehicle-requests' && <a href="/request-vehicle">Request a vehicle →</a>}
    </div>
    {error && <p role="alert">{error}</p>}
    <p role="status">{busy?'Updating…':notice}</p>
    {!busy && !result?.items.length && !error && <p>No records to show.</p>}
    <div className="staff-grid">{result?.items.map(row=>
      <Record key={row.id+(row.updatedAt || "")+'-'+(row.version || 0)} {...{row,path,owner,cars,booking,api,busy,run,load,setNotice}}/>)}</div>
    {(page>1 || result?.hasMore) && <div className="owner-shortcuts">
      <button disabled={busy || page===1} onClick={()=>run(()=>load(page-1))}>Previous</button>
      Page {page}
      <button disabled={busy || !result.hasMore} onClick={()=>run(()=>load(page+1))}>Next</button>
    </div>}
  </section>
}

function Record({row,path,owner,cars,booking,api,busy,run,load,setNotice}) {
  const [details,show] = useState(null)
  const [choices,setChoices] = useState([])
  const url = path+'/'+row.id
  const active = row.status!=='CLOSED'
  const car = cars?.find(c=>c.id===row.vehicleId)
  const status = row.status || (row.resolvedAt?'Resolved':'Open')
  function update(data) {
    run(async ()=>{
      const saved = await api(url,'PATCH',data)
      show(null)
      await load()
      setNotice('Updated · '+(saved.status || (saved.resolvedAt?'Resolved':'Open')))
    })
  }
  function inspect() {
    if (details) return show(null)
    run(async ()=>{
      const item = await api(url)
      setChoices(owner && ['SOURCING','MATCHED'].includes(item.status) ?
        (await api(url+'/candidates')).items : [])
      show(item)
    })
  }
  return <article>
    <header><small>{date(row.createdAt)}</small><span>{status.toLowerCase()}</span> <ThreadBadge section="enquiries" id={row.id}/></header>
    <h3>{row.vehicle || (car ? car.year+' '+car.name : row.vehicleId || 'General enquiry')}</h3>
    {path==='enquiries' && <>
      <strong>{row.senderName}</strong><p>{row.contact}</p><div className="chat-history">
        <Bubble receipt={'enquiry:'+row.id} owner={owner} item={{body:row.message,author:'Customer',createdAt:row.createdAt}}/>
        {row.replies?.map(reply=><Bubble key={reply.id} owner={owner} item={reply} receipt={'enquiryReply:'+reply.id}/>)}
      </div>
      {!row.resolvedAt && <form onSubmit={e=>{
        e.preventDefault()
        update({action:'reply',message:e.currentTarget.elements.message.value,version:row.version})
      }}>
        <Composer busy={busy}/>
      </form>}
      {owner && <button disabled={busy} onClick={()=>update({version:row.version,status:row.resolvedAt?'open':'resolved'})}>{row.resolvedAt?'Reopen':'Mark resolved'}</button>}
    </>}
    {path==='inspections' && <>
      <strong>{row.date} · {row.time} WAT</strong>
      <p>{join(row.area,row.channel)}</p>
      {owner && <p>{join(row.customer?.name,row.customer?.email)}</p>}
      {row.requestId && <small>Request {row.requestId}</small>}
      {!row.cancelledAt && Date.parse(row.preferredAt)>Date.now() && <div>
        {owner && !row.confirmedAt && <button disabled={busy} onClick={()=>update({action:'confirm'})}>Confirm inspection</button>}
        <button disabled={busy} onClick={()=>confirm('Cancel this inspection?') && update({action:'cancel'})}>Cancel inspection</button>
      </div>}
    </>}
    {path==='vehicle-requests' && <>
      {owner && <strong>{row.customer?.name}</strong>}
      <p>{join(formatPrice(Number(row.budgetNaira)),row.state)}</p>
      {row.followUpAt && <strong>Follow-up · {date(row.followUpAt)}</strong>}
      <button disabled={busy} onClick={inspect} aria-expanded={!!details}>{details?'Hide details':'View request'}</button>
      {details && <>
        <p>{join(details.preferredYears,details.condition,details.town,details.timing,details.flexibility)}</p>
        <p>{details.preferences}</p><p>{join(details.channel,details.contact)}</p>
        {details.events.map((e,i)=><p key={i}><small>{date(e.createdAt)} · {e.note}</small></p>)}
        {details.matches.map(m=><section key={m.id}><strong>{title(m)}</strong>
          {!owner && booking(m.id,row.id)}</section>)}
        {owner && active && <form onSubmit={e=>{
          e.preventDefault()
          update({action:'source',followUpAt:new Date(e.target.elements.when.value+':00+01:00').toISOString()})
        }}>
          <label>Next follow-up (WAT)<input required type="datetime-local" name="when"/></label>
          <button disabled={busy}>{row.status==='MATCHED'?'Restart sourcing and clear matches':'Schedule follow-up'}</button>
        </form>}
        {owner && ['SOURCING','MATCHED'].includes(row.status) &&
          (choices.length ? choices.filter(c=>!details.matches.some(m=>m.id===c.id)).map(c=>
            <button key={c.id} disabled={busy} onClick={()=>update({action:'propose',vehicleId:c.id})}>Propose {title(c)}</button>) : <p>No available matches.</p>)}
        {active && <button disabled={busy} onClick={()=>confirm('Close this sourcing request?') && update({action:'close'})}>Close request</button>}
      </>}
    </>}
  </article>
}
