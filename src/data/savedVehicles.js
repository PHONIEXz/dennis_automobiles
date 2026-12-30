import { customerKey } from '../pages/Access'
import { useState } from 'react'
import { vehicles } from './vehicles'

const key = 'dennis-saved-vehicles'

export function useSavedVehicles() {
  const [saved, setSaved] = useState(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(customerKey(key)) ?? '[]')
      return Array.isArray(ids) ? ids.filter(id => vehicles.some(vehicle => vehicle.id === id)) : []
    } catch {
      return []
    }
  })

  function toggleSaved(id) {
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
