import {Gauge,History,ClipboardCheck,Files} from 'lucide-react'
import {sections,documents} from '../../backend/src/listing-fields'
import './listing.css'

const icons=[Gauge,History,ClipboardCheck,Files]
export default function VehicleDetails({details={}}) {
  return <div className="report-grid vehicle-record">
    {sections.map(([title,items],index)=>{
      const Icon=icons[index]
      return <section key={title} className={'buyer-info'+(index%2?' estimate':'')}>
        <h2><Icon/>{title}</h2>
        {index===3 && <p>Checks are recorded by Dennis Automobiles. Review the originals before purchase.</p>}
        <dl>{items.map(([key,label,type,,unit])=>{
          const value=details[key]
          const missing=documents.includes(key)?'Not checked':key==='faults'?'Not disclosed':'Not recorded'
          return <div key={key}><dt>{label}</dt><dd>{value==null?missing:type==='date'?
            new Date(value).toLocaleDateString('en-NG',{dateStyle:'medium',timeZone:'Africa/Lagos'}):value+(unit||'')}</dd></div>
        })}</dl>
      </section>
    })}
  </div>
}
