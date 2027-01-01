import {useEffect,useState} from 'react'
import {ArrowUpRight,CarFront,Users,ClipboardCheck,ChartColumn} from 'lucide-react'
import {formatPrice} from '../src/data/vehicles'
import {wat} from '../src/fulfilment'
import './overview.css'

const tasks=[
  ['support','Support awaiting reply','support'],
  ['orders','Orders awaiting approval','orders'],
  ['reservations','Reservation requests','reservations'],
  ['expiring','Holds expiring within 72 hours','reservations'],
  ['deliveries','Pending deliveries','orders'],
  ['collections','Pending collections','orders'],
  ['inspections','Inspection requests','inspections'],
  ['scheduled','Confirmed inspections from today','inspections'],
  ['enquiries','Open enquiries','enquiries'],
  ['sourcing','Open sourcing requests','vehicle-requests']
]
const month=value=>new Date(value+'-01T12:00Z').toLocaleDateString('en-NG',{month:'short',year:'numeric',timeZone:'Africa/Lagos'})
const quantity=(n,label)=>(n || 0)+' '+label+(n===1?'':'s')
const price=value=>formatPrice(BigInt(value || 0))

function Ranking({title,items,caption}) {
  return <article>
    <h2>{title}</h2><p>{caption}</p>
    {!items.length && <p>No activity recorded yet.</p>}
    <ol>{items.map(({name,count},i)=><li key={i}>
      <span>{name}</span><b>{count}</b>
      <meter min="0" max={items[0].count} value={count} aria-label={name}/>
    </li>)}</ol>
  </article>
}

export default function BusinessOverview({api,select}) {
  const [series,setSeries]=useState('sales')
  const [data,setData]=useState(null)
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState('')
  async function refresh() {
    setBusy(true)
    setError('')
    try {setData(await api('overview'))}
    catch(e) {setError(e.message)}
    finally {setBusy(false)}
  }
  useEffect(()=>{refresh()},[])
  const current=data?.months.at(-1)
  const stock=data?.inventory
  const peak=Math.max(1,...(data?.months || []).map(m=>m[series]))
  return <section className="business work" aria-busy={busy}>
    <header><p>{data?'Updated '+wat(data.asOf):'Dealership activity'}</p>
      <button disabled={busy} onClick={refresh}>{busy?'Updating…':'Refresh overview'}</button></header>
    {error && <p role="alert">{error}</p>}
    {data && <>
      <div className="metrics">
        {[[CarFront,'Available stock',price(stock.AVAILABLE?.value),quantity(stock.AVAILABLE?.count,'vehicle')+' at asking price'],
          [ClipboardCheck,'Reserved stock',price(stock.RESERVED?.value),quantity(stock.RESERVED?.count,'vehicle')+' on hold'],
          [ChartColumn,'Sales this month',price(current.value),quantity(current.sales,'completed handover')],
          [Users,'Customer accounts',data.customers,current.joined+' joined this month']
        ].map(([Icon,label,total,hint])=><article key={label}>
          <header><span>{label}</span><Icon size={20}/></header><strong>{total}</strong><small>{hint}</small>
        </article>)}
      </div>
      <div className="staff-grid">
        <article>
          <h2>Sales and customer growth</h2>
          <div className="series">{[['sales','Vehicles sold'],['joined','New accounts']].map(([key,label])=>
            <button key={key} aria-pressed={series===key} onClick={()=>setSeries(key)}>{label}</button>)}</div>
          <div className="plot" aria-label="Monthly totals">
            {data.months.map(m=><div key={m.month}>
              <div className="column"><b>{m[series]}</b>
                <svg width="100%" height={Math.max(2,Math.round(94*m[series]/peak))} aria-hidden="true"><rect width="100%" height="100%" rx="3"/></svg>
              </div>
              <small>{month(m.month).split(' ')[0]}</small>
            </div>)}
          </div>
          <p>Order values exclude delivery charges. The current month is still in progress.</p>
          <table>
            <thead><tr><th>Month</th><th>Sold</th><th>Order value</th><th>New accounts</th></tr></thead>
            <tbody>{data.months.map(m=><tr key={m.month}>
              <th scope="row">{month(m.month)}</th><td>{m.sales}</td><td>{price(m.value)}</td><td>{m.joined}</td>
            </tr>)}</tbody>
          </table>
          <p>Stock and sales figures exclude payments. Drafts and sold vehicles are excluded from stock.</p>
        </article>
        <article>
          <h2>Pending activities</h2>
          <ul>{tasks.map(([key,label,target])=><li key={key}>
            <button onClick={()=>select(target)}><span>{label}</span><b className={data.pending[key]?'due':''}>{data.pending[key]}</b><ArrowUpRight size={16}/></button>
          </li>)}</ul>
        </article>
        <Ranking title="Most viewed vehicles" items={data.popular} caption="Last 30 days · One view per customer per listing each day."/>
        <Ranking title="Most requested brands" items={data.brands} caption="Last 30 days · Recognised makes in sourcing requests."/>
      </div>
    </>}
  </section>
}
