import {MessagesSquare,RefreshCw,ChevronDown,LockKeyhole} from 'lucide-react'
import {Bubble,Composer} from './Messages'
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
    {row.intent && <div className="order-intent" data-receipt={owner?'saleRequest:'+row.id:undefined}><strong>{owner?'Buyer’s request':'Your request'}</strong>
      <p>{row.intent}</p>
      <small>Terms and privacy policy accepted · {row.policyVersion} · {wat(row.acceptedAt)}</small>
    </div>}
    <details onToggle={e=>setOpen(e.currentTarget.open)}>
      <summary><MessagesSquare size={20}/><div>Order messages<small>{last?'Last reply from '+(last.author===mine?'you':last.author.toLowerCase()):'Private conversation'}</small></div><ChevronDown size={18}/></summary>
      <div className="thread-actions">
        <LockKeyhole size={14}/> Private · Only you and the {owner?'buyer':'dealership'}
        <button type="button" disabled={busy} aria-label="Refresh messages" title="Refresh messages" onClick={()=>sync()}><RefreshCw size={16}/></button>
        {more && <button type="button" disabled={busy} onClick={()=>sync('older')}>Earlier messages</button>}
      </div>
      {offline && <p role="alert">Could not load the latest messages. Refresh to reconnect.</p>}
      <div className="thread-log" ref={log} role="log" aria-label="Order messages">
        {items.map(item=><Bubble key={item.id} item={item} owner={owner} receipt={'orderMessage:'+item.id}/>)}
        {status && !items.length && <p className="chat-empty">No replies yet</p>}
      </div>
      {canSend && <form onSubmit={e=>{e.preventDefault();sync('send')}}>
        <Composer label={'Message to the '+(owner?'buyer':'dealership')} sendLabel="Send message" limit={1000}
          value={draft} busy={busy || offline} onChange={e=>setDraft(e.target.value)}/>
        <small>Never share passwords, codes or payment details.</small>
      </form>}
      {error && <p role="alert">{error}</p>}
      {(!active(row.status) || (status && !active(status))) && <p>This conversation is closed.</p>}
      {canSend && <WhatsAppLink owner={owner} row={row}/>}
      {canSend && owner && !row.whatsappConsent && <small>The buyer has not opted in to WhatsApp contact.</small>}
    </details>
  </section>
}
