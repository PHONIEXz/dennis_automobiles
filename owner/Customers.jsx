import {useEffect,useState} from 'react'

export default function Customers({api}) {
  const [data,setData] = useState(null)
  const [busy,setBusy] = useState(true)
  const [error,setError] = useState('')
  async function load(page=1) {
    setError('')
    setBusy(true)
    try { setData(await api('account/customers?page='+page)) }
    catch(e) { setError(e.message) }
    finally { setBusy(false) }
  }
  useEffect(()=>{load()},[])
  return <section className="work" aria-busy={busy}>
    <div className="owner-shortcuts">
      <button disabled={busy} onClick={()=>load(data?.page)}>Refresh</button>
      {data && (data.page>1 || data.hasMore) && <>
        <button disabled={busy || data.page===1} onClick={()=>load(data.page-1)}>Previous</button>
        Page {data.page}
        <button disabled={busy || !data.hasMore} onClick={()=>load(data.page+1)}>Next</button>
      </>}
    </div>
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">Loading customers…</p>}
    {data?.items.length===0 && <p>No customer accounts yet.</p>}
    <div className="staff-grid">{data?.items.map(({id,priorPurchase,sales,name,email,profile,createdAt,_count})=>
      <article key={email}>
        <small>Joined {new Date(createdAt).toLocaleDateString('en-NG',{dateStyle:'medium',timeZone:'Africa/Lagos'})}</small>
        <h3>{name}</h3>
        <p>{email}</p>
        <p>{[profile?.phone,profile?.state].filter(Boolean).join(' · ')}</p>
        <p>Enquiries {_count.enquiries} · Inspections {_count.inspections} · Sourcing requests {_count.requests}</p>
        <p>Completed orders {_count.sales}</p>
        <details className="purchase-history">
          <summary>View previous purchases</summary>
          {sales?.length ? <>
            {_count.sales>5 && <small>Latest five completed orders</small>}
            {sales.map(order=><p key={order.id}>{order.title} · {order.id.slice(0,10).toUpperCase()} · {new Date(order.updatedAt).toLocaleDateString('en-NG',{timeZone:'Africa/Lagos'})}</p>)}
          </> : <p>No completed online orders.</p>}
          {priorPurchase && <p>Previous purchase verified by the dealership.</p>}
          {!_count.sales && <p>Verify an earlier offline purchase only after checking your records. This enables reservation requests.</p>}
        </details>
        {!_count.sales && <button disabled={busy} onClick={async ()=>{
          if (!confirm((priorPurchase?'Remove prior purchase verification for ':'Confirm a previous purchase by ')+email+'?')) return
          setBusy(true)
          try {
            await api('account/eligibility','PATCH',{customerId:id,verified:!priorPurchase})
            await load(data.page)
          } catch(e) { setError(e.message); setBusy(false) }
        }}>{priorPurchase?'Previous purchase verified · Undo':'Verify previous purchase'}</button>}
      </article>)}</div>
  </section>
}
