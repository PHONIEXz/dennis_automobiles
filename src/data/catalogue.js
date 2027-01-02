import { vehicles } from './vehicles.js'

// Illustrative towns and curated groups for the sample listings only.
const samples = {
  10: ['Lekki','Executive','Luxury'],
  11: ['Ibadan','Family cars','Fuel-efficient'],
  12: ['Ikeja','Luxury'],
  1: ['Lekki', 'Recent arrivals', 'Executive', 'Luxury'],
  2: ['Ibadan', 'Family cars', 'Executive', 'Fuel-efficient'],
  3: ['Ikeja', 'Luxury'],
  4: ['Abeokuta', 'Recent arrivals', 'Family cars', 'Luxury'],
  5: ['Ogbomoso', 'First cars', 'Family cars', 'Fuel-efficient'],
  6: ['Lekki', 'Executive', 'Family cars'],
  7: ['Ikeja', 'First cars', 'Fuel-efficient'],
  8: ['Ibadan', 'First cars', 'Recent arrivals'],
  9: ['Sagamu', 'Recent arrivals', 'Family cars']
}
export const stock = vehicles.map(car => {
  if (car.managed) return car
  const [town,...groups] = samples[car.id] || []
  const make = car.name.startsWith('Range Rover ') ? 'Range Rover' : car.name.split(' ')[0]
  return {...car, town, groups, make, model:car.name.slice(make.length+1)}
})
export const unique = values => [...new Set(values.filter(Boolean))].sort()
export const years = unique(stock.map(car=>car.year))
export const collections = [
  ...[10,20,50].map(m => ({name:'Under ₦'+m+'m',limit:m*1e6,includes:car=>car.price<m*1e6})),
  ...['Recent arrivals','First cars','Family cars','Executive','Luxury','Fuel-efficient']
    .map(name=>({name,includes:car=>car.groups.includes(name)}))
].filter(group=>stock.some(car=>car.availability==='Available' && group.includes(car)))

export function matches(car, filters) {
  const alias = car.condition === 'Foreign Used' ? 'tokunbo' : car.condition === 'Locally Used' ? 'nigerian used' : ''
  const text = [car.name,car.year,car.location,car.town,car.condition,car.type,car.fuel,car.transmission,alias].join(' ').toLowerCase()
  return filters.q.toLowerCase().trim().split(/\s+/).every(term=>text.includes(term))
    && ['availability','make','model','town','condition','type','fuel','transmission'].every(k=>!filters[k] || car[k]===filters[k])
    && (!filters.state || filters.state===car.location)
    && (!filters.from || car.year>=Number(filters.from))
    && (!filters.to || car.year<=Number(filters.to))
    && (!filters.budget || car.price<=Number(filters.budget))
}
