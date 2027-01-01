import { live, whatsapp, profile as account } from '../inventory'
import { useSubmission } from '../workflows'
import { useState } from 'react'
import { X, Send } from 'lucide-react'

const emailAddress = import.meta.env.VITE_DEALERSHIP_EMAIL

export default function EnquiryModal({ open, onClose, vehicle }) {
  if (!open) return null
  return <Form onClose={onClose} vehicle={vehicle}/>
}
function Form({onClose,vehicle}) {
  const whatsappNumber=whatsapp()
  const submission = useSubmission('enquiries')
  const [submitted, setSubmitted] = useState(false)
  const [form, setForm] = useState({ name: account?.name || '', email: account?.email || '', phone: account?.phone || '', message: '' })
  const update = e => setForm({ ...form, [e.target.name]: e.target.value })
  const messageHint = vehicle
    ? 'Ask about availability, documents, inspection or delivery.'
    : 'Include your preferred vehicle, budget in naira, state and any must-haves.'
  const enquiryText = vehicle
    ? `Hello Dennis Automobiles, I’d like to ask about the ${vehicle.year} ${vehicle.name} listed in ${vehicle.location}.`
    : 'Hello Dennis Automobiles, I’d like help finding a vehicle.'
  const whatsappUrl = /^234[789]\d{9}$/.test(whatsappNumber ?? '')
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(enquiryText)}`
    : null
  const submit = e => {
    e.preventDefault()
    if (live) {
      const message = vehicle && !vehicle.managed
        ? '[Sample reference: '+vehicle.year+' '+vehicle.name+'] '+form.message.trim()
        : form.message
      return submission.send({...form,message,vehicleId:vehicle?.managed ? vehicle.id : undefined},()=>setSubmitted(true))
    }
    if (!emailAddress) return
    const subject = encodeURIComponent(`Vehicle enquiry${vehicle ? `: ${vehicle.name}` : ''}`)
    const body = encodeURIComponent(`Name: ${form.name}\nEmail: ${form.email}\nPhone: ${form.phone}\n\n${form.message}`)
    window.location.href = `mailto:${emailAddress}?subject=${subject}&body=${body}`
    setSubmitted(true)
  }
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="enquiry-modal" role="dialog" aria-modal="true" aria-label="Make an enquiry" onMouseDown={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close"><X /></button>
        {live && !account ? <a className="primary-btn" href={'/login?next='+encodeURIComponent(vehicle?'/vehicles/'+vehicle.id:'/home')}>Sign in to enquire</a> :
        live && submitted ? <div role="status"><h2>Enquiry received</h2><a href="/customer?section=enquiries">View my enquiries →</a></div> : submitted ? <div className="success-state"><div className="success-icon">✓</div><h2>Your email app should open shortly.</h2><p>Review the message and send it to the dealership. Your enquiry is sent when you send the draft.</p><button className="primary-btn" onClick={onClose}>Close</button></div> :
        <>
          <div className="eyebrow">LET'S TALK</div>
          <h2>Tell us what you're looking for.</h2>
          <p className="form-intro">{vehicle ? `You're enquiring about the ${vehicle.name}.` : 'Share a few details and our team can follow up.'}</p>
          {live && vehicle && !vehicle.managed && <p>This is a sample. Your enquiry about a similar vehicle goes to the dealership.</p>}
          {whatsappUrl && <div className="contact-options"><a className="primary-btn" href={whatsappUrl}>Continue on WhatsApp</a></div>}
          {!live && !emailAddress && <p className="form-intro">Online email enquiries will open once the dealership confirms its contact address.</p>}
          <form onSubmit={submit}>
            <label>Your name<input name="name" value={form.name} onChange={update} required placeholder="Full name" /></label>
            <div className="form-row">
              <label>Email address<input name="email" type="email" value={form.email} onChange={update} required placeholder="you@example.com" /></label>
              <label>Phone number<input name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={update} placeholder="080… or +234 80…" /></label>
            </div>
            <label>Message<textarea maxLength={1900} name="message" value={form.message} onChange={update} required placeholder={messageHint} rows="4" /></label>
            <button className="primary-btn full-btn" type="submit" disabled={live?submission.busy:!emailAddress}><Send size={16} /> {live?"Send enquiry":"Continue with email"}</button>
            {submission.error && <p role="alert">{submission.error}</p>}
          </form>
        </>}
      </section>
    </div>
  )
}