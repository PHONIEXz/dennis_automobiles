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
        setData({...values,version})
        setNotice('Saved. Customers will see the updated details on their next page load.')
      }
    } catch(e) {setError(e.message)}
    finally {setBusy(false)}
  }
  useEffect(()=>{run()},[])
  return <section className="work">
    <p>These details appear on the storefront and customer support page. They do not change your owner login.</p>
    {data && <form key={data.version} onSubmit={e=>{e.preventDefault();run(e.currentTarget)}}>
      <div className="listing-fields">
        <label>Support email<input required type="email" name="email" maxLength={254} defaultValue={data.email}/></label>
        {['phone','whatsapp'].map(key=><label key={key}>{key==='phone'?'Business phone':'WhatsApp'}
          <input type="tel" name={key} pattern="(0|[+]?234)[789][0-9]{9}" placeholder="08012345678" defaultValue={data[key]}/></label>)}
        <label>Opening hours (WAT)<input name="hours" maxLength={160} defaultValue={data.hours}/></label>
        <label>Dealership address<input name="address" maxLength={240} defaultValue={data.address}/></label>
      </div>
      <div className="owner-shortcuts"><button className="save-listing" disabled={busy}>Save business settings</button></div>
    </form>}
    {error && <p role="alert">{error} <button onClick={()=>run()}>Reload settings</button></p>}
    {notice && <p role="status">{notice}</p>}
  </section>
}
