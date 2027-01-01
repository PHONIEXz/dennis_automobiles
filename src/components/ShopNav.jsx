import {live} from '../inventory'
import { CarFront, ClipboardList, Heart, House, LayoutDashboard } from 'lucide-react'
import './shopNav.css'

const links = [
  ['Catalogue', '/catalogue', CarFront],
  live ? ['Enquiries','/customer?section=enquiries',ClipboardList] : ['Orders', '/orders', ClipboardList],
  ['Saved', '/customer?section=saved', Heart]
]

export default function ShopNav({ saved = false }) {
  const path = location.pathname.replace(/\/$/, '')
  const active = saved ? 'Saved' : path === '/orders' ? 'Orders' : path === '/customer' ? '' : 'Catalogue'
  return <header className="buyer-bar">
    <a href="/home" aria-label="Customer home"><House size={19}/><span>Home</span></a>
    <nav aria-label="Vehicle shopping">
      {links.map(([title, url, Icon]) =>
        <a key={title} href={url} aria-current={active===title ? 'page' : undefined}>
          <Icon size={18}/>{title}
        </a>)}
    </nav>
    <a href="/customer" aria-label="Customer dashboard"><LayoutDashboard size={19}/><span>Dashboard</span></a>
  </header>
}
