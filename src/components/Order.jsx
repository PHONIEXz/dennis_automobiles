import LiveOrder from './LiveOrder'

export default function Order({car}) {
  return car.managed && car.availability==='Available' ? <LiveOrder car={car}/> : null
}
