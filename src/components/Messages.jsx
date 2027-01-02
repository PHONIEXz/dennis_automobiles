import {Send,Store,UserRound} from 'lucide-react'
import './messages.css'

const stamp=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Africa/Lagos'})

export function Bubble({item,owner,receipt}) {
  const dealer=item.author==='Dealership'
  const mine=Boolean(owner)===dealer
  const Icon=dealer?Store:UserRound
  return <div className="chat-line" data-receipt={mine?undefined:receipt} data-mine={mine}>
    <div className="chat-avatar"><Icon size={16} aria-hidden="true"/></div>
    <div className="chat-text">
      <b>{mine?'You':dealer?'Dennis Automobiles':'Buyer'}</b>
      <p>{item.body}</p>
      <time dateTime={item.createdAt}>{stamp.format(new Date(item.createdAt))} WAT</time>
    </div>
  </div>
}

export function Composer({busy,sendLabel='Send reply',label='Reply',limit=2000,...props}) {
  return <div className="chat-compose">
    <textarea name="message" aria-label={label} required maxLength={limit} rows={2} disabled={busy}
      placeholder="Write a message…" {...props}/>
    <button type="submit" aria-label={sendLabel} title={sendLabel} disabled={busy || props.value?.trim()===''}><Send size={19}/></button>
  </div>
}
