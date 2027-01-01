// The catalogue API orders published vehicles by Featured, then newest.
export function featuredCars(vehicles,photos) {
  const available=vehicles.filter(car=>car.managed && (!car.status || car.status==='Available'))
  const examples=vehicles.filter(car=>!car.managed && car.featured && photos[car.id])
  return available.concat(examples).slice(0,3)
}
