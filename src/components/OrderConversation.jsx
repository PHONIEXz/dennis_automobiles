import {useEffect,useRef,useState} from 'react'
import {wat} from '../fulfilment'
import WhatsAppLink from './WhatsAppLink'

const active=status=>['APPROVED','PENDING'].includes(status)

export default function OrderConversation({row,owner,api}) {
  const [open,setOpen]=useState(false)
  const [items,setItems]=useState([])
  const [more,setMore]=useState(false)
  const [status,setStatus]=useState(null)
  const [draft,setDraft]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [offline,setOffline]=useState(false)
  const pending=useRef(false)
  const log=useRef(null)
  const path='orders/'+row.id
  const mine=owner?'Dealership':'Buyer'
  const latest=items.at(-1)
  const preview=row.messages?.[0]
  const last=(preview?.id || 0)>(latest?.id || 0)?preview:latest
  const canSend=active(row.status) && active(status)
  async function sync(mode='refresh') {
    if (pending.current) return
    pending.current=true
    const older=mode==='older'
    const sending=mode==='send'
    if (mode!=='poll') {
      setBusy(true)
      setError('')
    }
    try {
      if (sending) {
        await api(path,'PATCH',{action:'message',body:draft.trim(),version:latest?.id || 0})
        setDraft('')
      }
      const data=await api(path+'/messages'+(older?'?before='+items[0].id:''))
      setOffline(false)
      setStatus(data.status)
      const box=log.current
      const bottom=box && box.scrollHeight-box.scrollTop-box.clientHeight<32
      const height=box?.scrollHeight || 0
      // Preserve loaded history unless a whole page of replies arrived between refreshes.
      const overlap=!older && items.length && data.items.some(item=>item.id===latest.id)
      if (!overlap) setMore(data.hasMore)
      setItems(older?[...data.items,...items]:overlap?[...items,...data.items.filter(item=>item.id>latest.id)]:data.items)
      requestAnimationFrame(()=>{
        if (!box) return
        if (older) box.scrollTop=box.scrollHeight-height
        else if (sending || bottom || !latest) box.scrollTop=box.scrollHeight
      })
    } catch(e) {
      if (sending) setError(e.message)
      else setOffline(true)
    } finally {
      pending.current=false
      setBusy(false)
    }
  }
  useEffect(()=>{
    if (!open) return
    sync()
  },[open,preview?.id])
  useEffect(()=>{
    if (!open || !active(row.status)) return
    const timer=setInterval(()=>{if(!document.hidden) sync('poll')},15000)
    return ()=>clearInterval(timer)
  },[open,items,row.status])
  return <section className="order-thread">
    {row.intent && <div className="order-intent"><strong>{owner?'Buyer’s request':'Your request'}</strong>
      <p>{row.intent}</p>
      <small>Terms and privacy policy accepted · {row.policyVersion} · {wat(row.acceptedAt)}</small>
    </div>}
    <details onToggle={e=>setOpen(e.currentTarget.open)}>
      <summary>Order messages {last && <small>· Last reply from {last.author===mine?'you':last.author.toLowerCase()}</small>}</summary>
      <p>Only you and the {owner?'buyer':'dealership'} can see this conversation. Keep it about this order. Never share passwords, codes or payment details.</p>
      <div className="thread-actions">
        <button type="button" disabled={busy} onClick={()=>sync()}>Refresh messages</button>
        {more && <button type="button" disabled={busy} onClick={()=>sync('older')}>Earlier messages</button>}
      </div>
      {offline && <p role="alert">Could not load the latest messages. Refresh to reconnect.</p>}
      <div className="thread-log" ref={log} role="log" aria-label="Order messages">
        {items.map(item=><div key={item.id} data-mine={item.author===mine}>
          <small>{item.author===mine?'You':item.author} · {wat(item.createdAt)}</small>
          <p>{item.body}</p>
        </div>)}
      </div>
      {canSend && <form onSubmit={e=>{e.preventDefault();sync('send')}}>
        <label>Message to the {owner?'buyer':'dealership'}
          <textarea rows={3} value={draft} required maxLength={1000} disabled={busy}
            placeholder="Confirm a detail or propose a time to talk." onChange={e=>setDraft(e.target.value)}/>
        </label>
        <button className="thread-send" type="submit" disabled={busy || offline || !draft.trim()}>Send message</button>
      </form>}
      {error && <p role="alert">{error}</p>}
      {(!active(row.status) || (status && !active(status))) && <p>This conversation is closed.</p>}
      {canSend && <WhatsAppLink owner={owner} row={row}/>}
      {canSend && owner && !row.whatsappConsent && <small>The buyer has not opted in to WhatsApp contact.</small>}
    </details>
  </section>
}
