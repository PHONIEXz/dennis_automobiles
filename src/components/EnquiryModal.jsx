import { useState } from 'react'
import { X, Send } from 'lucide-react'

const whatsappNumber = import.meta.env.VITE_DEALERSHIP_WHATSAPP?.replace(/[ +()-]/g, '')
const emailAddress = import.meta.env.VITE_DEALERSHIP_EMAIL

export default function EnquiryModal({ open, onClose, vehicle }) {
  const [submitted, setSubmitted] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' })
  if (!open) return null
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
        {submitted ? <div className="success-state"><div className="success-icon">✓</div><h2>Your email app should open shortly.</h2><p>Review the message and send it to the dealership. Your enquiry is sent when you send the draft.</p><button className="primary-btn" onClick={onClose}>Close</button></div> :
        <>
          <div className="eyebrow">LET'S TALK</div>
          <h2>Tell us what you're looking for.</h2>
          <p className="form-intro">{vehicle ? `You're enquiring about the ${vehicle.name}.` : 'Share a few details and our team can follow up.'}</p>
          {whatsappUrl && <div className="contact-options"><a className="primary-btn" href={whatsappUrl}>Continue on WhatsApp</a></div>}
          {!emailAddress && <p className="form-intro">Online email enquiries will open once the dealership confirms its contact address.</p>}
          <form onSubmit={submit}>
            <label>Your name<input name="name" value={form.name} onChange={update} required placeholder="Full name" /></label>
            <div className="form-row">
              <label>Email address<input name="email" type="email" value={form.email} onChange={update} required placeholder="you@example.com" /></label>
              <label>Phone number<input name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={update} placeholder="080… or +234 80…" /></label>
            </div>
            <label>Message<textarea name="message" value={form.message} onChange={update} required placeholder={messageHint} rows="4" /></label>
            <button className="primary-btn full-btn" type="submit" disabled={!emailAddress}><Send size={16} /> Continue with email</button>
          </form>
        </>}
      </section>
    </div>
  )
}