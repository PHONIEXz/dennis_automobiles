import {useState,useEffect} from 'react'

export default function BusinessSettings({api}) {
  const [data,setData]=useState(null)
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  async function run(form) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (!form) setData(await api('business'))
      else {
        const values=Object.fromEntries(new FormData(form))
        const {version}=await api('business','PUT',{...values,version:data.version})
        setData({...Object.fromEntries(Object.entries(values).map(([key,value])=>[key,value.trim()])),version})
        setNotice('Saved. Customers will see the updated details on their next page load.')
      }
    } catch(e) {setError(e.message)}
    finally {setBusy(false)}
  }
  useEffect(()=>{run()},[])
  return <section className="work">
    <p>This email appears on the website and in customer support. Changing it leaves the sign-in address and email sender unchanged.</p>
    {data && <form key={data.version} onSubmit={e=>{e.preventDefault();run(e.currentTarget)}}>
      <h3>Public contact details</h3>
      <p>Only the email is required. Leave any other field blank to hide it from customers.</p>
      <div className="listing-fields business-fields">
        <label>Public contact email<input required type="email" name="email" maxLength={254} defaultValue={data.email}/></label>
        {['phone','whatsapp'].map(key=><label key={key}>{key==='phone'?'Business phone':'WhatsApp'}
          <input type="tel" name={key} pattern="(0|[+]?234)[789][0-9]{9}" placeholder="Nigerian mobile number" defaultValue={data[key]}/></label>)}
        <label>Opening hours (WAT)<input placeholder="Days and opening times" name="hours" maxLength={160} defaultValue={data.hours}/></label>
        <label>Dealership address<input placeholder="Street, town and state" name="address" maxLength={240} defaultValue={data.address}/></label>
        <label>Collection and delivery
          <textarea rows={3} name="delivery" maxLength={400} defaultValue={data.delivery}
            placeholder="Where you deliver, how to arrange collection and when charges apply"/>
        </label>
      </div>
      <div className="owner-shortcuts"><button className="save-listing" disabled={busy}>Save business settings</button></div>
    </form>}
    {error && <p role="alert">{error} <button onClick={()=>run()}>Reload settings</button></p>}
    {notice && <p role="status">{notice}</p>}
  </section>
}
