import {live} from '../inventory'
import {useEffect,useState} from 'react'
import {LayoutGrid,ShieldCheck,Heart,History,Search,MessagesSquare,CalendarCheck,ShoppingBag,CalendarDays} from 'lucide-react'

const groups=[
  ['Dashboard',[['overview','Overview',LayoutGrid]]],
  ['My vehicles',[['saved','Saved vehicles',Heart],['recent','Recently viewed',History]]],
  ['Dealership',[['requests','Requests',Search],['enquiries','Enquiries',MessagesSquare],['inspections','Inspections',CalendarCheck]]],
  ['Purchases',[['orders','Orders',ShoppingBag],['reservations','Reservations',CalendarDays]]],
  ...(live?[['Account security',[['security','Security',ShieldCheck]]]]:[])
]
const account=['Notifications','Profile','Support'].map(label=>[label.toLowerCase(),label])
const all=[...groups,['Account',account]]
const links=all.flatMap(([,rows])=>rows)
export const heading=label=>label==='Requests'?'Vehicle requests':label
function locationSection() {
  const tab=new URLSearchParams(location.search).get('section')
  return links.find(([key])=>key===tab)?.[1] || 'Overview'
}

export function useDashboardSection() {
  const [section,setSection]=useState(locationSection)
  useEffect(()=>{
    const back=()=>setSection(locationSection())
    window.addEventListener('popstate',back)
    return ()=>window.removeEventListener('popstate',back)
  },[])
  useEffect(()=>{document.title=heading(section)+' · Customer dashboard | Dennis Automobiles'},[section])
  function change(next) {
    if (next===section) return
    const [key]=links.find(([,label])=>label===next)
    window.history.pushState(null,'','/customer?section='+key)
    setSection(next)
    window.scrollTo(0,0)
  }
  return [section,change]
}

export default function DashboardNav({section,change}) {
  return <>
    <nav aria-label="Dashboard sections">{groups.map(([title,rows])=>
      <div key={title}>
        {title!=='Dashboard' && <small>{title}</small>}
        {rows.map(([key,label,Icon])=><button key={key} aria-current={section===label?'page':undefined}
          aria-pressed={section===label} onClick={()=>change(label)}><Icon size={19}/>{heading(label)}</button>)}
      </div>)}</nav>
    <select aria-label="Dashboard section" value={section} onChange={e=>change(e.target.value)}>
      {all.map(([title,rows])=><optgroup key={title} label={title}>{rows.map(([key,label])=>
        <option key={key} value={label}>{heading(label)}</option>)}</optgroup>)}
    </select>
  </>
}
