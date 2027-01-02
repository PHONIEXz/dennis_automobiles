import {ThreadBadge,useMessageRefresh} from './components/Unread'
import {Bubble,Composer} from './components/Messages'
import {useEffect,useState} from 'react'
import {customerApi,useSubmission} from './workflows'
import {wat} from './fulfilment'
import './work.css'

function NewTicket({sent}) {
  const {busy,error,send}=useSubmission('support')
  return <form className="service-form" onSubmit={e=>{
    e.preventDefault()
    send(Object.fromEntries(new FormData(e.currentTarget)),sent)
  }}>
    <h3>Ask the dealership</h3>
    <label>Subject<input name="subject" minLength={3} maxLength={120} required/></label>
    <label>Message<textarea rows={4} name="message" maxLength={2000} required/></label>
    <p>Include your reference if relevant. Leave out passwords, codes and financial details.</p>
    {error && <p role="alert">{error}</p>}
    <button className="primary-btn" disabled={busy}>Send support request</button>
  </form>
}

export default function SupportInbox({api=customerApi,owner=false,activity=false}) {
  const [data,setData]=useState(null)
  const [filter,setFilter]=useState('')
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState('')
  const [receipt,setReceipt]=useState('')
  const page=data?.page || 1
  async function load(target=page,status=filter,row,action,message) {
    setBusy(true)
    setError('')
    try {
      if (row) await api('support/'+row.id,'PATCH',{action,message,version:row.version})
      const query='?page='+target+(status?'&status='+status:'')
      setData(await api((activity?'activity':'support')+query))
      setFilter(status)
    } catch(e) {setError(e.message)}
    finally {setBusy(false)}
  }
  useMessageRefresh('support',()=>load(1,''))
  useEffect(()=>{load()},[])
  const ref=id=>id.slice(0,10).toUpperCase()
  return <section className="work inbox" aria-busy={busy}>
    {!owner && <>
      <NewTicket key={receipt} sent={({id})=>{setReceipt(id);load(1,'')}}/>
      {receipt && <p role="status">Request sent · {ref(receipt)}</p>}
      <h3>Your support requests</h3>
    </>}
    {activity && <p>Successful owner actions in Lagos time. References identify the affected records.</p>}
    <div className="owner-shortcuts">
      {!activity && <select aria-label="Support status" disabled={busy} value={filter} onChange={e=>load(1,e.target.value)}>
        <option value="">All requests</option><option value="OPEN">Awaiting dealership</option>
        <option value="ANSWERED">Answered</option><option value="RESOLVED">Resolved</option>
      </select>}
      <button disabled={busy} onClick={()=>load()}>Refresh</button>
      {page>1 && <button disabled={busy} onClick={()=>load(page-1)}>Previous</button>}
      {data?.hasMore && <button disabled={busy} onClick={()=>load(page+1)}>Next</button>}
    </div>
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Updating…</p>}
    {!data?.items.length && data && <p>No matching records.</p>}
    <div className="staff-grid">{data?.items.map(row=>activity?
      <article key={row.id}>
        <header><span>{row.area}</span><small>{wat(row.createdAt)}</small></header>
        <h3>{row.action}</h3>
        {row.reference && <small>Reference {ref(row.reference)}</small>}
      </article>:
      <article key={row.id}>
        <header><span>{row.status==='OPEN'?'Awaiting dealership':row.status.toLowerCase()}</span> · {ref(row.id)} <ThreadBadge section="support" id={row.id}/></header>
        <h3>{row.subject}</h3>
        {owner && <p>{row.customer.name} · {row.customer.email}</p>}
        <details>
          <summary>Conversation ({row.messages.length})</summary>
          <div className="chat-history">{row.messages.map(m=><Bubble key={m.id} item={m} owner={owner} receipt={'ticketMessage:'+m.id}/>)}</div>
          {row.status==='RESOLVED'?<button disabled={busy} onClick={()=>load(page,filter,row,'reopen')}>Reopen request</button>:
          <form key={row.version} onSubmit={e=>{
            e.preventDefault()
            load(page,filter,row,'reply',new FormData(e.currentTarget).get('message'))
          }}>
            <Composer busy={busy}/>
            <button type="button" disabled={busy} onClick={()=>load(page,filter,row,'resolve')}>Resolve request</button>
          </form>}
        </details>
      </article>)}</div>
  </section>
}
