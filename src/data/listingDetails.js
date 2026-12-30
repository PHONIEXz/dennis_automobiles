// Fictional history and inspection notes. MPG is the EPA combined rating for the example variant.
const examples = {
  1: ['4MATIC AWD',22,'mercedes-benz/gle-class',1,'Oil and filters changed at 17,900 km','Air suspension held level during the check','Light scuff on the rear bumper'],
  2: ['Front-wheel drive',31,'toyota/camry',1,'Service invoice at 30,000 km','Brakes responded evenly on a short road test','Small chip on the bonnet'],
  3: ['Four-wheel drive',21,'land-rover/range-rover-sport',2,'Last recorded service at 42,000 km','Suspension height controls responded','Rear parking sensor works intermittently'],
  4: ['All-wheel drive',24,'lexus/rx-350',1,'First service recorded at 10,000 km','Reversing camera and seat controls tested','Kerb marks on the left front wheel'],
  5: ['Front-wheel drive',26,'honda/accord',2,'Oil change at 50,000 km','Air conditioning cooled both front zones','Wear on the driver’s seat bolster'],
  6: ['Four-wheel drive',null,null,0,'Pre-delivery service pending','Delivery checklist still open','Not yet assessed'],
  7: ['Front-wheel drive',29,'toyota/corolla',3,'Records incomplete before 120,000 km','Cold start and idle checked','Front suspension knock over bumps'],
  8: ['Front-wheel drive',33,'honda/civic',2,'Transmission fluid changed at 100,000 km','Gear selection and steering checked','Right headlamp lens is cloudy'],
  9: ['Front-wheel drive',26,'toyota/rav4',1,'Filters changed at 75,000 km','Tailgate and rear seat latches checked','Small dent on the rear passenger door']
}

export function listingDetails(id,year) {
  const [drive,mpg,path,owners,service,findings,faults]=examples[id]
  return {
    drive, mpg, owners, service, findings, faults,
    inspected: id===6 ? 'Pending' : (10+id)+' Nov 2026',
    consumption: mpg ? (235.215/mpg).toFixed(1) : '13.0',
    source: mpg ? 'https://www.edmunds.com/'+path+'/'+year+'/mpg/' :
      'https://uae.yallamotor.com/new-cars/toyota/land-cruiser-prado/2022/4-0l-exr',
    availability: id===3 ? 'Reserved' : id===5 ? 'Sold' : 'Available',
    tour: id===1 ? '/cars/gle-tour.mp4' : null
  }
}
