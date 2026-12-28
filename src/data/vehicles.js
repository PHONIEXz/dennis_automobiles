export const vehicles = [
  {
    id: 1, name: 'Mercedes-Benz GLE 450', year: 2022, condition: 'Foreign Used',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '18,400 km',
    price: 98500000, location: 'Lagos', featured: true,
    image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1400&q=85',
    description: 'A refined luxury SUV with a spacious cabin, confident road presence and a balanced blend of comfort and performance.'
  },
  {
    id: 2, name: 'Toyota Camry XSE', year: 2021, condition: 'Foreign Used',
    type: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', mileage: '31,200 km',
    price: 42500000, location: 'Oyo', featured: true,
    image: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1400&q=85',
    description: 'A practical and comfortable sedan with a sporty character, generous passenger space and everyday usability.'
  },
  {
    id: 3, name: 'Range Rover Sport', year: 2020, condition: 'Locally Used',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '46,000 km',
    price: 79500000, location: 'Lagos', featured: true,
    image: 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=85',
    description: 'A commanding premium SUV with an elegant interior and a confident stance.'
  },
  {
    id: 4, name: 'Lexus RX 350', year: 2023, condition: 'Foreign Used',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '12,800 km',
    price: 112000000, location: 'Ogun', featured: false,
    image: 'https://images.unsplash.com/photo-1606016159991-dfe4f2746ad5?auto=format&fit=crop&w=1400&q=85',
    description: 'A quiet, comfortable luxury crossover designed around thoughtful details and a smooth driving experience.'
  },
  {
    id: 5, name: 'Honda Accord Touring', year: 2020, condition: 'Locally Used',
    type: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', mileage: '52,100 km',
    price: 36800000, location: 'Oyo', featured: false,
    image: 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1400&q=85',
    description: 'A well-proportioned executive sedan with a comfortable cabin and useful technology.'
  },
  {
    id: 6, name: 'Toyota Land Cruiser Prado', year: 2022, condition: 'Brand New',
    type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', mileage: '0 km',
    price: 158000000, location: 'Lagos', featured: false,
    image: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1400&q=85',
    description: 'A capable and versatile SUV suited to long journeys, city driving and demanding roads.'
  },
]

export const formatPrice = (amount) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount)
