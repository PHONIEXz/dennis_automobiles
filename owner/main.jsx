import { createRoot } from 'react-dom/client'
const entry = import.meta.env.VITE_INVENTORY==='live' ? import('./Inventory') : import('./OwnerDashboard')
entry.then(({default:Dashboard})=>createRoot(document.getElementById('root')).render(<Dashboard/>))
