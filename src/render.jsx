import Policies from './pages/Policies'
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import './showcase.css'
import { CustomerPage } from './pages/InternalPages.jsx'

import { OrderPage, ComparePage, Catalogue, Listing, VehicleRequest } from './pages/Shopping.jsx'

import { Access, customer } from './pages/Access.jsx'

const path = window.location.pathname.replace(/\/$/, '')
const pages = {
  '/home': ['Customer home', App],
  '/orders': ['My orders', OrderPage],
  '/compare': ['Compare vehicles', ComparePage],
  '/catalogue': ['Vehicle catalogue', Catalogue],
  '/request-vehicle': ['Request a Vehicle', VehicleRequest],
  '/vehicles': ['Vehicle details', Listing],
 '/customer': ['Customer area', CustomerPage] }
const [title, Page] = pages[path.startsWith('/vehicles/') ? '/vehicles' : path] ?? ['', App]
const signedIn = customer()
const authPage = path === '/login' || path === '/signup'
const requested = new URLSearchParams(location.search).get('next') || '/home'
const validRoute = /^\/(home|orders|catalogue|compare|customer|request-vehicle|vehicles\/[a-zA-Z0-9-]+)(\?.*)?$/
const next = validRoute.test(requested) ? requested : '/home'
const query = new URLSearchParams(location.search)
query.delete('_vercel_share')
const destination = authPage ? next : path + (query.size ? '?' + query : '')
const needsAccess = !signedIn && (authPage || Boolean(title))
if (signedIn && authPage) location.replace(next)
window.addEventListener('pageshow', event => {
  if (event.persisted && customer()?.email !== signedIn?.email) location.reload()
})
if (path==='/privacy' || path==='/terms') document.title=(path==='/privacy'?'Privacy notice':'Terms of use')+' | Dennis Automobiles'
else if (needsAccess) document.title = path === '/signup' ? 'Sign up | Dennis Automobiles' : 'Log in | Dennis Automobiles'
else if (title) document.title = `${title} | Dennis Automobiles`

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {path==='/privacy' || path==='/terms' ? <Policies isPrivacy={path==='/privacy'}/> : needsAccess ? <Access signup={path === '/signup'} destination={destination} />
      : <Page />}
  </React.StrictMode>,
)