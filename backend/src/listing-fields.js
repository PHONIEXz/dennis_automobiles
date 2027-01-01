// Shared by the owner form, API validator and customer report.
export const documents=['registration','ownershipProof','customs','roadworthiness']
const checks=['Pending review','Verified by dealership','Issue found','Unavailable','Not applicable']
export const sections=[
  ['Specifications',[
    ['engine','Engine or motor','text'],
    ['drive','Drivetrain',['Front-wheel drive','Rear-wheel drive','All-wheel drive','Four-wheel drive']],
    ['power','Power output','text'],
    ['consumption','Fuel consumption','number',200,' L/100 km'],
    ['seats','Seats','number',100],
    ['colour','Exterior colour','text'],
    ['features','Equipment and features','textarea']
  ]],
  ['Ownership and history',[
    ['owners','Previous owners','number',1000],
    ['history','Ownership history','textarea'],
    ['service','Service and maintenance','textarea'],
    ['accidents','Accident and repair history','textarea']
  ]],
  ['Inspection report',[
    ['inspected','Inspection date','date'],
    ['findings','Inspection findings','textarea'],
    ['faults','Known faults','textarea']
  ]],
  ['Document checks',[
    ['reviewed','Review date','date'],
    ['registration','Registration',checks],
    ['ownershipProof','Proof of ownership',checks],
    ['customs','Customs clearance',checks],
    ['roadworthiness','Roadworthiness certificate',checks],
    ['documentNotes','Document notes','textarea']
  ]]
]
export const fields=sections.flatMap(([,items])=>items)
export const today=()=>new Date(Date.now()+3600000).toISOString().slice(0,10)
export function detailError(data) {
  if (!!data.inspected!==!!data.findings) return 'Include both the inspection date and findings.'
  if (!data.reviewed && documents.some(key=>['Verified by dealership','Issue found'].includes(data[key])))
    return 'Enter a review date for checked documents.'
  if (documents.some(key=>data[key]==='Issue found') && !data.documentNotes)
    return 'Describe the document issue in Document notes.'
}
