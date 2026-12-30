import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import { AdminPage, CustomerPage } from './pages/InternalPages.jsx'

import { ComparePage, Catalogue, Listing, VehicleRequest } from './pages/Shopping.jsx'

const path = window.location.pathname.replace(/\/$/, '')
const pages = {
  '/compare': ['Compare vehicles', ComparePage],
  '/catalogue': ['Vehicle catalogue', Catalogue],
  '/request-vehicle': ['Request a Vehicle', VehicleRequest],
  '/vehicles': ['Vehicle details', Listing],
 '/customer': ['Customer area', CustomerPage], '/admin': ['Dealership administration', AdminPage] }
const [title, Page] = pages[path.startsWith('/vehicles/') ? '/vehicles' : path] ?? ['', App]
if (title) document.title = `${title} | Dennis Automobiles`

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Page />
  </React.StrictMode>,
)