import {live,profile,request} from '../inventory'
import {useRef} from 'react'
import { customerKey } from '../pages/Access'
import { useState } from 'react'
import { vehicles } from './vehicles'

const key = 'dennis-saved-vehicles'

export function useSavedVehicles() {
  const pending = useRef(false)
  const [saved, setSaved] = useState(() => {
    try {
      const ids = live ? profile?.saved : JSON.parse(localStorage.getItem(customerKey(key)) ?? '[]')
      return Array.isArray(ids) ? ids.filter(id => vehicles.some(vehicle => vehicle.id === id)) : []
    } catch {
      return []
    }
  })

  async function toggleSaved(id) {
    if (live) {
      if (!profile) return location.assign('/login?next='+encodeURIComponent(location.pathname))
      if (pending.current) return
      pending.current = true
      try {
        const result = await request('account/favourites',{listing:id,saved:!saved.includes(id)})
        profile.saved = result.saved
        setSaved(result.saved.filter(key=>vehicles.some(v=>v.id===key)))
      } catch (error) { window.alert('Could not update favourites. '+error.message) }
      finally { pending.current = false }
      return
    }
    const next = saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id]
    setSaved(next)
    try {
      localStorage.setItem(customerKey(key), JSON.stringify(next))
    } catch {
      // Saving remains available for this visit if storage is blocked.
    }
  }

  return [saved, toggleSaved]
}
