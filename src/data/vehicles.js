import { samples,items,hiddenSamples } from '../inventory.js'
import { listingDetails } from './listingDetails.js'
import { photos } from './photos.js'

export const listings = [
  {
    id:10, name:'Mercedes-Benz GLE 450', year:2019, condition:'Foreign Used', type:'SUV',
    transmission:'Automatic', fuel:'Petrol', mileage:'On request', price:98500000, location:'Lagos',
    featured:true, illustratedVariant:'3.0L inline-six', drive:'4MATIC AWD',
    description:'A blue GLE with a roomy cabin, all-wheel drive and AMG Line styling.'
  },
  {
    id:11, name:'Toyota Camry Hybrid XLE', year:2022, condition:'Foreign Used', type:'Sedan',
    transmission:'Automatic', fuel:'Hybrid', mileage:'On request', price:42500000, location:'Oyo',
    featured:true, illustratedVariant:'2.5L hybrid', drive:'Front-wheel drive',
    description:'A Midnight Black Metallic saloon with a petrol-electric drivetrain for everyday commuting.'
  },
  {
    id:12, name:'Range Rover Sport SVR', year:2020, condition:'Locally Used', type:'SUV',
    transmission:'Automatic', fuel:'Petrol', mileage:'On request', price:79500000, location:'Lagos',
    featured:true, illustratedVariant:'5.0L supercharged V8', drive:'Four-wheel drive',
    description:'A performance SUV in Verbier Silver with a contrasting roof and a supercharged V8.'
  },
  {
    id: 1, illustratedVariant: '3.0L inline-six', name: 'Mercedes-Benz GLE 450', year: 2022, condition: 'Foreign Used',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '18,400 km',
    price: 98500000, location: 'Lagos', featured: false,
    description: 'A refined luxury SUV with a spacious cabin, confident road presence and a balanced blend of comfort and performance.'
  },
  {
    id: 2, illustratedVariant: '2.5L four-cylinder', name: 'Toyota Camry XSE', year: 2021, condition: 'Foreign Used',
    type: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', mileage: '31,200 km',
    price: 42500000, location: 'Oyo', featured: false,
    description: 'A practical and comfortable sedan with a sporty character, generous passenger space and everyday usability.'
  },
  {
    id: 3, illustratedVariant: 'P400 · 3.0L inline-six', name: 'Range Rover Sport', year: 2020, condition: 'Locally Used',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '46,000 km',
    price: 79500000, location: 'Lagos', featured: false,
    description: 'A commanding premium SUV with an elegant interior and a confident stance.'
  },
  {
    id: 4, illustratedVariant: '2.4L turbo four-cylinder', name: 'Lexus RX 350', year: 2023, condition: 'Foreign Used',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '12,800 km',
    price: 112000000, location: 'Ogun', featured: false,
    description: 'A quiet, comfortable luxury crossover designed around thoughtful details and a smooth driving experience.'
  },
  {
    id: 5, illustratedVariant: '2.0L turbo four-cylinder', name: 'Honda Accord Touring', year: 2020, condition: 'Locally Used',
    type: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', mileage: '52,100 km',
    price: 36800000, location: 'Oyo', featured: false,
    description: 'A well-proportioned executive sedan with a comfortable cabin and useful technology.'
  },
  {
    id: 6, illustratedVariant: '4.0L V6', name: 'Toyota Land Cruiser Prado', year: 2022, condition: 'Brand New',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '0 km',
    price: 158000000, location: 'Lagos', featured: false,
    description: 'A capable and versatile SUV suited to long journeys, city driving and demanding roads.'
  },
  {
    id: 7, illustratedVariant: 'LE · 1.8L four-cylinder', name: 'Toyota Corolla', year: 2010, condition: 'Locally Used',
    type: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', mileage: '142,000 km',
    price: 8500000, location: 'Lagos', featured: false,
    description: 'A compact four-door option for daily commuting and a first car.'
  },
  {
    id: 8, illustratedVariant: 'LX · 1.8L four-cylinder', name: 'Honda Civic', year: 2014, condition: 'Locally Used',
    type: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', mileage: '108,500 km',
    price: 14500000, location: 'Oyo', featured: false,
    description: 'A compact saloon for town driving with a separate boot for luggage.'
  },
  {
    id: 9, illustratedVariant: '2.5L four-cylinder', name: 'Toyota RAV4', year: 2018, condition: 'Foreign Used',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '78,000 km',
    price: 31800000, location: 'Ogun', featured: false,
    description: 'A family crossover with a higher seating position and flexible luggage space.'
  },
]

export const viewNames = ['Front', 'Side', 'Rear', 'Interior', 'Dashboard', 'Engine']

export const vehicles = !samples ? items : items.concat(listings.filter(car=>!hiddenSamples.includes(car.id)).map(car => {
  const photo=photos[car.id]
  if (photo) {
    const image='/featured/'+photo.file
    return {...car,photo,image,views:[image],availability:'Available'}
  }
  const views = viewNames.map(angle => '/cars/' + car.id + '-' + angle.toLowerCase() + '.webp')
  return {...car, ...listingDetails(car.id,car.year), views, image:views[0]}
}))

export const formatPrice = (amount) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount)
