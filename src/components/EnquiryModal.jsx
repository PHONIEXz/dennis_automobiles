import { useState } from 'react'
import { X, Send } from 'lucide-react'

export default function EnquiryModal({ open, onClose, vehicle }) {
  const [submitted, setSubmitted] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' })
  if (!open) return null
  const update = e => setForm({ ...form, [e.target.name]: e.target.value })
  const submit = e => {
    e.preventDefault()
    const subject = encodeURIComponent(`Vehicle enquiry${vehicle ? `: ${vehicle.name}` : ''}`)
    const body = encodeURIComponent(`Name: ${form.name}\nEmail: ${form.email}\nPhone: ${form.phone}\n\n${form.message}`)
    window.location.href = `mailto:contact@dennisautomobiles.com?subject=${subject}&body=${body}`
    setSubmitted(true)
  }
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="enquiry-modal" role="dialog" aria-modal="true" aria-label="Make an enquiry" onMouseDown={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close"><X /></button>
        {submitted ? <div className="success-state"><div className="success-icon">✓</div><h2>Your email app should open shortly.</h2><p>Review the message and send it to the dealership. The contact address is a placeholder until the client confirms the official address.</p><button className="primary-btn" onClick={onClose}>Close</button></div> :
        <>
          <div className="eyebrow">LET'S TALK</div>
          <h2>Tell us what you're looking for.</h2>
          <p className="form-intro">{vehicle ? `You're enquiring about the ${vehicle.name}.` : 'Share a few details and our team can follow up.'}</p>
          <form onSubmit={submit}>
            <label>Your name<input name="name" value={form.name} onChange={update} required placeholder="Full name" /></label>
            <div className="form-row">
              <label>Email address<input name="email" type="email" value={form.email} onChange={update} required placeholder="you@example.com" /></label>
              <label>Phone number<input name="phone" value={form.phone} onChange={update} placeholder="+234" /></label>
            </div>
            <label>Message<textarea name="message" value={form.message} onChange={update} required placeholder="I'm interested in..." rows="4" /></label>
            <button className="primary-btn full-btn" type="submit"><Send size={16} /> Continue with email</button>
          </form>
        </>}
      </section>
    </div>
  )
}