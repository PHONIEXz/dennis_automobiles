import {describe,wat} from './fulfilment'

const localTime=value=>new Date(Date.parse(value)+3600000).toISOString().slice(0,16)
export default function Fulfilment({row,owner,busy,send,complete}) {
  const events=row.events || []
  const latest=events[0]
  const version=latest?.id || 0
  const stage=latest?.stage || 'approved'
  const active=row.status==='APPROVED'
  const collection=row.method==='Garage collection'
  const moving=['dispatch','progress'].includes(stage)
  const booked=['schedule','ready'].includes(stage)
  const appointment=events.find(e=>e.stage==='schedule')
  const action=collection?(owner?'schedule':'suggest'):(moving?'progress':'dispatch')
  const label={suggest:'Suggest collection time',schedule:booked?'Reschedule collection':'Confirm collection',
    dispatch:'Mark as dispatched',progress:'Post delivery update'}[action]
  function submit(e) {
    e.preventDefault()
    const fields=Object.fromEntries(new FormData(e.currentTarget))
    send({action,version,...fields,at:new Date(fields.at+':00+01:00').toISOString().replace('.000Z','Z')})
  }
  if (!active && !latest) return null
  return <section className="fulfilment">
    {latest && <p role="status"><strong>{describe(latest)}</strong></p>}
    {stage==='ready' && appointment && <p>{wat(appointment.at)} · {appointment.note}</p>}
    {events.length>0 && <details>
      <summary>Order history</summary>
      <ol>{events.map(e=><li key={e.id}>{describe(e)}<small>{wat(e.createdAt)}</small></li>)}</ol>
    </details>}
    {active && !owner && (stage==='suggest' || (!collection && !moving)) &&
      <p>{collection?'Awaiting dealership confirmation.':'The dealership is preparing your vehicle.'}</p>}
    {active && (owner || (collection && stage==='approved')) &&
      <form key={version} onSubmit={submit}>
        <label>{collection?'Collection time':'Expected arrival'} (WAT)
          <input disabled={busy} required type="datetime-local" name="at" defaultValue={stage==='suggest'?localTime(latest.at):''}/>
        </label>
        {owner && <label>{collection?'Garage address':'Current location or delivery update'}
          <input disabled={busy} required minLength={3} maxLength={240} name="note" defaultValue={appointment?.note || ''}/>
        </label>}
        <button disabled={busy}>{label}</button>
      </form>}
    {active && owner && stage==='schedule' && <button disabled={busy} onClick={()=>send({action:'ready',version})}>Ready for collection</button>}
    {active && owner && (moving || stage==='ready') && complete}
  </section>
}
