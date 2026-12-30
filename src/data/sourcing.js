import { customerKey } from '../pages/Access'
import { stock } from './catalogue'

export function requests() {
  const rows = JSON.parse(sessionStorage.getItem(customerKey('demoRequests')) || '[]')
  if (!Array.isArray(rows)) throw new Error('Invalid request history')
  return rows
}

export function storeRequest(item) {
  const rows = [item, ...requests().filter(row => row.reference !== item.reference)]
  sessionStorage.setItem(customerKey('demoRequests'), JSON.stringify(rows))
  return rows
}

export function suitable(car, request) {
  const words = request.vehicle.toLowerCase().split(/\W+/).filter(Boolean)
  const exact = vehicle => words.length > 0 && words.every(word => (vehicle.name+' '+vehicle.type).toLowerCase().includes(word))
  const similar = request.flexibility === 'Open to similar models' &&
    stock.some(vehicle => exact(vehicle) && vehicle.type === car.type)
  const years = request.year?.match(/\d{4}/g)?.map(Number) || []
  const [first, last = first] = years
  return car.availability === 'Available' && car.price <= Number(request.budget)
    && (request.flexibility === 'Open to other years' || !first || ((/^up to/i.test(request.year) || car.year >= first)
      && (/^from/i.test(request.year) || car.year <= last)))
    && (request.condition === 'Flexible' || request.condition === car.condition)
    && (exact(car) || similar)
    && (request.flexibility === 'Open to other states' || !request.state || car.location === request.state)
}
