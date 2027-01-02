import {createContext,useContext,useEffect,useState} from 'react'
import {Bell,Inbox} from 'lucide-react'
import {customerApi} from '../workflows'

const labels={orders:'Orders',enquiries:'Enquiries',support:'Support'}
const path='messages/unread'
const reset='dennis:message-refresh'

export function useMessageRefresh(section,load) {
  useEffect(()=>{
    const handle=e=>{if(e.detail===section) load()}
    window.addEventListener(reset,handle)
    return ()=>window.removeEventListener(reset,handle)
  },[section,load])
}

const Threads=createContext([])
export function ThreadBadge({section,id}) {
  const n=useContext(Threads).filter(i=>i.section===section && i.thread===id).length
  return n?<b className="thread-badge">{n} unread</b>:null
}

export default function Unread({children,api=customerApi,section,change,owner=false}) {
  const [items,setItems]=useState(null)
  const [notice,setNotice]=useState(null)
  useEffect(()=>{
    if (!notice) return
    const timer=setTimeout(()=>setNotice(null),6500)
    return ()=>clearTimeout(timer)
  },[notice])
  const [offline,setOffline]=useState(false)
  useEffect(()=>{
    let active=true,busy=false,initial=true
    const visible=new Map()
    const observer=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting,intersectionRect} of entries) {
        if(isIntersecting && intersectionRect.height>=Math.min(32,target.offsetHeight)) visible.set(target,Date.now())
        else visible.delete(target)
      }
    },{threshold:[0,0.1,0.5,1]})
    const tracked=new Set()
    let pending=new Set()
    async function update(poll=false) {
      if (!active || busy || document.hidden) return
      const keys=[]
      for(const el of tracked) if(!el.isConnected || !pending.has(el.dataset.receipt)){
        observer.unobserve(el)
        tracked.delete(el)
        visible.delete(el)
      }
      if(pending.size) for(const el of document.querySelectorAll('[data-receipt]')){
        const key=el.dataset.receipt
        if(!pending.has(key)) continue
        if(!tracked.has(el)){observer.observe(el);tracked.add(el)}
        if(Date.now()-visible.get(el)>700 && el.getClientRects().length) keys.push(key)
      }
      if(!poll && !keys.length) return
      busy=true
      try {
        if(keys.length) await api(path,'PATCH',{keys:keys.slice(0,100)})
        const result=await api(path)
        if(!active) return
        const incoming=result.items.filter(i=>!pending.has(i.key))
        if(!initial && incoming.length) setNotice({section:incoming[0].section,n:incoming.length})
        initial=false
        pending=new Set(result.items.map(i=>i.key))
        setItems(result.items)
        setOffline(false)
      } catch {if(active)setOffline(true)}
      finally {busy=false}
    }
    const refresh=()=>update(true)
    const resume=()=>{if(document.hidden){visible.clear();observer.disconnect();tracked.clear()}else refresh()}
    refresh()
    const timer=setInterval(refresh,15000)
    const read=setInterval(()=>update(),1000)
    document.addEventListener('visibilitychange',resume)
    window.addEventListener('focus',refresh)
    return ()=>{
      active=false
      observer.disconnect()
      clearInterval(timer)
      clearInterval(read)
      document.removeEventListener('visibilitychange',resume)
      window.removeEventListener('focus',refresh)
    }
  },[api])
  const count=items?.length || 0
  function visit(key) {
    setNotice(null)
    if (section.toLowerCase()===key) window.dispatchEvent(new CustomEvent(reset,{detail:key}))
    else change(owner?key:labels[key])
  }
  return <>
  <div className="unread-bar" data-active={count>0}>
    <div role="status" aria-live="polite">
      {count?<Bell size={19}/>:<Inbox size={19}/>}
      {offline?'Message updates paused':!items?'Checking messages…':count?count+' unread message'+(count===1?'':'s'):'No unread messages'}
    </div>
    {Object.entries(labels).map(([key,label])=>{
      const n=items?.filter(i=>i.section===key).length
      return n?<button key={key} onClick={()=>visit(key)}>{label} <b>{n}</b></button>:null
    })}
  </div>
  {notice && <button className="message-toast" onClick={()=>visit(notice.section)}>
    <Bell size={17}/> {notice.n===1?'New message':notice.n+' new messages'} · {labels[notice.section]}
  </button>}
  <Threads.Provider value={items || []}>{children}</Threads.Provider>
  </>
}
