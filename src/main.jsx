import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import { AdminPage, CustomerPage } from './pages/InternalPages.jsx'

const path = window.location.pathname.replace(/\/$/, '')
const pages = { '/customer': ['Customer area', CustomerPage], '/admin': ['Dealership administration', AdminPage] }
const [title, Page] = pages[path] ?? ['', App]
if (title) document.title = `${title} | Dennis Automobiles`

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Page />
  </React.StrictMode>,
)