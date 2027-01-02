import {sections,fields,today} from '../backend/src/listing-fields'

export function readDetails(form) {
  const details={}
  for (const [key,,type] of fields) {
    const value=form.get('detail-'+key)?.trim()
    form.delete('detail-'+key)
    if (value) details[key]=type==='number'?Number(value):value
  }
  return details
}

export default function ListingDetails({details={},specs=false}) {
  return <section className="listing-record">
    <p>Customers can see these details. Leave unknown fields blank. Omit names, addresses, VINs and document numbers.</p>
    {sections.filter((_,index)=>specs ? index===0 : index>0).map(([title,items])=><details key={title} open={specs}>
      <summary>{title}</summary>
      {title==='Document checks' && <p>Only mark a document verified after checking it. Record the review date and explain any issues.</p>}
      <div className="listing-fields">{items.map(([key,label,type,max,unit])=>{
        const props={name:'detail-'+key,defaultValue:details[key]??''}
        return <label key={key} className={type==='textarea'?'full-field':''}>{label}{unit && ' ('+unit.trim()+')'}
          {Array.isArray(type)?<select {...props}><option value="">Not recorded</option>
            {type.map(v=><option key={v}>{v}</option>)}</select>:
            type==='textarea'?<textarea {...props} rows={3} maxLength={1200}/>:
            type==='date'?<input {...props} type="date" min="1900-01-01" max={today()}/>:
            type==='number'?<input {...props} type="number" min={key==='owners'?0:key==='consumption'?0.01:1}
              step={key==='consumption'?0.01:1} max={max}/>:<input {...props} maxLength={100}/>}
        </label>
      })}</div>
    </details>)}
  </section>
}
