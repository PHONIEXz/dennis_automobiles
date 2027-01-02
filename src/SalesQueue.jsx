import {ThreadBadge,useMessageRefresh} from './components/Unread'
import OrderConversation from './components/OrderConversation'
import Fulfilment from './Fulfilment'
import {useState,useEffect,useRef} from 'react'
import {formatPrice} from './data/vehicles'
import {customerApi} from './workflows'
import './work.css'

const date = value=>new Date(value).toLocaleString('en-NG',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Lagos'})+' WAT'
export default function SalesQueue({kind,api=customerApi,owner=false,renderOrder}) {
  const hold = kind==='reservations'
  const [data,setData] = useState(null)
  const [filter,setFilter] = useState('')
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const pending = useRef(false)
  const page = data?.page || 1
  async function load(target=page,status=filter,row,action) {
    if (pending.current) return
    pending.current=true
    setBusy(true)
    setError('')
    try {
      if (row) await api(kind+'/'+row.id,'PATCH',typeof action==='string'?{action}:action)
      const query = '?page='+target+(status?'&status='+status:'')
      setData(await api(kind+query))
      setFilter(status)
    } catch(e) { setError(e.message) }
    finally { pending.current=false; setBusy(false) }
  }
  useMessageRefresh(kind,()=>load(1,''))
  useEffect(()=>{load()},[])
  useEffect(()=>{
    if (!data) return
    const timer=setTimeout(()=>load(),60000)
    return ()=>clearTimeout(timer)
  },[data])
  async function download(id) {
    setError('')
    try {
      const response=await fetch('/api/v1/orders/'+id+'/confirmation',{headers:{'X-Catalogue':'browser'},cache:'no-store'})
      if (!response.ok || !response.headers.get('content-type')?.includes('application/pdf')) throw Error()
      const link=document.createElement('a')
      link.href=URL.createObjectURL(await response.blob())
      link.download='Dennis-order-'+id.slice(0,10).toUpperCase()+'.pdf'
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(()=>URL.revokeObjectURL(link.href),60000)
    } catch {setError('Confirmation unavailable. Refresh your orders and try again.')}
  }
  function button(row,action,label,detail='') {
    return <button disabled={busy} onClick={()=>{
      if (window.confirm(label+' · '+row.title+'? '+detail)) load(page,filter,row,action)
    }}>{label}</button>
  }
  return <section className="work" aria-busy={busy}>
    <div className="owner-shortcuts">
      <select aria-label="Filter by status" disabled={busy} value={filter} onChange={e=>load(1,e.target.value)}>
        <option value="">All statuses</option>
        {['PENDING','APPROVED','DECLINED','CANCELLED',...(hold?['EXPIRED','CONVERTED']:['COMPLETED'])].map(s=>
          <option key={s} value={s}>{s.toLowerCase()}</option>)}
      </select>
      <button disabled={busy} onClick={()=>load()}>Refresh</button>
      {page>1 && <button disabled={busy} onClick={()=>load(page-1)}>Previous</button>}
      {data?.hasMore && <button disabled={busy} onClick={()=>load(page+1)}>Next</button>}
    </div>
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Updating {kind}…</p>}
    {data?.items.length===0 && <p>No {filter.toLowerCase()} {kind} to show.</p>}
    <div className="staff-grid">{data?.items.map(row=>
      <article key={row.id}>
        <header><span>{row.status.toLowerCase()}</span> · {row.id.slice(0,10).toUpperCase()} <ThreadBadge section="orders" id={row.id}/></header>
        <h3>{row.title}</h3>
        <strong>{formatPrice(row.price)}</strong>
        <p>Requested {date(row.createdAt)}</p>
        {owner && <p>{row.customer.name}{row.customer.email && " · "+row.customer.email}</p>}
        <p>{row.phone}</p>
        <p>{hold ? row.days+' day(s) from approval' : [row.method,row.address,row.state].filter(Boolean).join(' · ')}</p>
        {!hold && <OrderConversation api={api} owner={owner} row={row}/>}
        {!hold && !owner && ['APPROVED','COMPLETED'].includes(row.status) &&
          <button onClick={()=>download(row.id)}>Download confirmation (PDF)</button>}
        {!hold && <Fulfilment row={row} owner={owner} busy={busy} send={data=>load(page,filter,row,data)}
          complete={button(row,'complete','Complete handover','This marks the vehicle sold.')}/>}
        {row.status==='PENDING' && <>
          <p>Awaiting approval. This request does not hold the vehicle.</p>
          {owner ? <>
            {button(row,'approve','Approve','Other pending requests for this vehicle will be declined.')}
            {button(row,'decline','Decline')}
          </> : button(row,'cancel','Cancel request')}
        </>}
        {row.status==='APPROVED' && <>
          <p>{hold?'Reserved until '+date(row.expiresAt):'Approved '+date(row.approvedAt)}</p>
          {hold && renderOrder?.(row)}
          {(owner || hold) && button(row,'cancel',hold?'Release reservation':'Cancel order','This releases the vehicle.')}
        </>}
        {!['APPROVED','PENDING'].includes(row.status) && <p>Updated {date(row.updatedAt)}</p>}
      </article>)}</div>
  </section>
}
