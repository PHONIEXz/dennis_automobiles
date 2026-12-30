const listings = [
  {
    id: 1, name: 'Mercedes-Benz GLE 450', year: 2022, condition: 'Foreign Used',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '18,400 km',
    price: 98500000, location: 'Lagos', featured: true,
    description: 'A refined luxury SUV with a spacious cabin, confident road presence and a balanced blend of comfort and performance.'
  },
  {
    id: 2, name: 'Toyota Camry XSE', year: 2021, condition: 'Foreign Used',
    type: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', mileage: '31,200 km',
    price: 42500000, location: 'Oyo', featured: true,
    description: 'A practical and comfortable sedan with a sporty character, generous passenger space and everyday usability.'
  },
  {
    id: 3, name: 'Range Rover Sport', year: 2020, condition: 'Locally Used',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '46,000 km',
    price: 79500000, location: 'Lagos', featured: true,
    description: 'A commanding premium SUV with an elegant interior and a confident stance.'
  },
  {
    id: 4, name: 'Lexus RX 350', year: 2023, condition: 'Foreign Used',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '12,800 km',
    price: 112000000, location: 'Ogun', featured: false,
    description: 'A quiet, comfortable luxury crossover designed around thoughtful details and a smooth driving experience.'
  },
  {
    id: 5, name: 'Honda Accord Touring', year: 2020, condition: 'Locally Used',
    type: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', mileage: '52,100 km',
    price: 36800000, location: 'Oyo', featured: false,
    description: 'A well-proportioned executive sedan with a comfortable cabin and useful technology.'
  },
  {
    id: 6, name: 'Toyota Land Cruiser Prado', year: 2022, condition: 'Brand New',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '0 km',
    price: 158000000, location: 'Lagos', featured: false,
    description: 'A capable and versatile SUV suited to long journeys, city driving and demanding roads.'
  },
  {
    id: 7, name: 'Toyota Corolla', year: 2010, condition: 'Locally Used',
    type: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', mileage: '142,000 km',
    price: 8500000, location: 'Lagos', featured: false,
    description: 'A compact four-door option for daily commuting and a first car.'
  },
  {
    id: 8, name: 'Honda Civic', year: 2014, condition: 'Locally Used',
    type: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', mileage: '108,500 km',
    price: 14500000, location: 'Oyo', featured: false,
    description: 'A compact saloon for town driving with a separate boot for luggage.'
  },
  {
    id: 9, name: 'Toyota RAV4', year: 2018, condition: 'Foreign Used',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '78,000 km',
    price: 31800000, location: 'Ogun', featured: false,
    description: 'A family crossover with a higher seating position and flexible luggage space.'
  },
]

export const vehicles = listings.map(car => {
  const views = ['front','side','rear'].map(angle => '/cars/' + car.id + '-' + angle + '.webp')
  return {...car, views, image:views[0]}
})

export const formatPrice = (amount) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount)
