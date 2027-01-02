import { stock } from '../../src/data/catalogue.js'
import { connect, settings } from './database.js'

if (process.env.NODE_ENV === 'production' || process.env.TURSO_DATABASE_URL || process.env.TURSO_AUTH_TOKEN) {
  throw new Error('Sample inventory requires a local development database')
}
const db = connect(settings(process.env))
try {
  await db.$transaction(async tx => {
    await tx.customer.upsert({where:{id:"local-buyer"},update:{},create:{id:"local-buyer",name:"Tomi",email:"tomi@example.com"}})
    for (const car of stock.filter(item=>!item.photo)) {
      const id = String(car.id)
      await tx.vehicle.upsert({
        where:{id}, update:{},
        create:{
          id, make:car.make, model:car.model, year:car.year, bodyType:car.type,
          condition:car.condition.toUpperCase().replaceAll(' ','_'),
          state:car.location.toUpperCase(), town:car.town, priceNaira:BigInt(car.price),
          status:car.availability.toUpperCase(), mileageKm:Number(car.mileage.replace(/\D/g,'')),
          fuel:car.fuel, transmission:car.transmission, description:car.description,
          media:{create:car.views.map((path,position)=>({
            objectKey:path.slice(1), position, caption:car.name+' · '+path.split('-').at(-1).split('.')[0]
          }))}
        }
      })
    }
  })
  console.log('Local sample inventory ready')
} finally {
  await db.$disconnect()
}
