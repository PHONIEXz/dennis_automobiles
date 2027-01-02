import Showroom from './components/Showroom'
import { featuredCars } from './featured'
import { photos } from './data/photos'
import {business,whatsapp} from './inventory'
import { customer, Featured, MemberWelcome } from './pages/Access'
import { useMemo, useState } from 'react'
import { ArrowRight, ArrowUpRight, MapPin, CarFront, Headset, CheckCircle2 } from 'lucide-react'
import Header from './components/Header'
import VehicleCard from './components/VehicleCard'
import VehicleModal from './components/VehicleModal'
import EnquiryModal from './components/EnquiryModal'
import { useSavedVehicles } from './data/savedVehicles'
import { stock as vehicles } from './data/catalogue'
const buyerQuestions = [
  ['What is the difference between the vehicle conditions?', 'Brand New means the vehicle is listed as new. Foreign Used (Tokunbo) means it was previously used abroad. Locally Used (Nigerian Used) means it was previously used in Nigeria. Ask for the mileage, ownership and service history before deciding.'],
  ['What should I check before buying?', 'Ask for the chassis number (VIN), service history and applicable ownership, registration and customs documents. Request a viewing or independent inspection and confirm the final price and any additional fees before paying.'],
  ['Can I collect my vehicle or request delivery?', 'Tell us whether you prefer garage collection or delivery in Lagos, Oyo or Ogun. Include your town or area so the team can confirm availability, timing and costs before you commit.'],
  ['What if I cannot find the car I want?', 'Send an enquiry with your preferred make or body type, budget in naira, preferred condition and state. Mention any must-haves such as automatic transmission or room for a family.'],
]

export default function App() {
  const member = customer()
  const highlights = useMemo(()=>featuredCars(vehicles, photos),[])
  const [menuOpen, setMenuOpen] = useState(false)
  const [favourites, toggleFavourite] = useSavedVehicles()
  const [selected, setSelected] = useState(null)
  const [enquiry, setEnquiry] = useState(false)
  const [enquiryVehicle, setEnquiryVehicle] = useState(null)

  const openEnquiry = vehicle => {
    if (!member) return window.location.assign('/login?next=/request-vehicle')
 setSelected(null); setEnquiryVehicle(vehicle || null); setEnquiry(true) }

  return (
    <>
      <Header menuOpen={menuOpen} setMenuOpen={setMenuOpen} member={member} />
      <main className="showcase">
        {member ? <MemberWelcome name={member.name} /> : <Showroom />}
        {member ? <section className="inventory section-pad" id="inventory">
          <div className="collection-intro">
            <div><div className="eyebrow">THE COLLECTION</div><h2>Featured vehicles</h2></div>
            <a className="primary-btn" href="/catalogue">View full catalogue <ArrowUpRight size={18}/></a>
          </div>
          <div className="vehicle-grid" id="vehicle-results">
            {highlights.map(vehicle => <VehicleCard key={vehicle.id} vehicle={vehicle}
              favourite={favourites.includes(vehicle.id)} onFavourite={toggleFavourite}
              onView={car => window.location.assign('/vehicles/' + car.id)}/>)}
          </div>
          {!highlights.length && <p>No featured vehicles right now.</p>}
          <div className="shop-row">
            <a className="text-link" href="/catalogue">Browse all vehicles <ArrowRight size={16}/></a>
            <a className="text-link" href="/request-vehicle">Request a vehicle <ArrowUpRight size={16}/></a>
          </div>
        </section>
        : <Featured />}
        <section className="about-section" id="about">
          <div className="about-image"><img src="/porsche.jpg" loading="lazy" alt="Sleek vehicle detail" /><span>THE DETAILS MATTER.</span></div>
          <div className="about-copy">
            <div className="eyebrow">THE DENNIS APPROACH</div>
            <h2>Buy with <em>confidence.</em></h2>
            <p>Compare the details, ask about a car’s history and arrange an inspection before you decide.</p>
            <div className="about-points">
              <div><CheckCircle2 /><span><strong>Know what you're considering</strong><small>Explore key vehicle details before you make an enquiry.</small></span></div>
              <div><CheckCircle2 /><span><strong>Speak to a real person</strong><small>Get help with questions, availability and next steps.</small></span></div>
              <div><CheckCircle2 /><span><strong>Choose your handover</strong><small>Request garage collection or ask about home delivery.</small></span></div>
            </div>
            <button className="primary-btn" onClick={() => openEnquiry()}>Talk to our team <ArrowUpRight size={17}/></button>
          </div>
        </section>

        <section className="process-section section-pad" id="process">
          <div className="section-heading">
            <div><div className="eyebrow">A SIMPLE JOURNEY</div><h2>From browsing<br />to <em>the road.</em></h2></div>
            <p>Take your time, ask the right questions and decide what works for you. Our team is here to help you move forward.</p>
          </div>
          <div className="process-grid">
            <div><span>01</span><CarFront /><h3>Explore</h3><p>Browse the collection and compare the vehicles that catch your eye.</p></div>
            <div><span>02</span><Headset /><h3>Enquire</h3><p>Ask about a vehicle, its details, availability or your preferred next step.</p></div>
            <div><span>03</span><MapPin /><h3>Arrange</h3><p>Discuss collection at the garage or request home delivery, subject to confirmation.</p></div>
          </div>
        </section>

        <section className="buyer-guide section-pad" id="buyer-guide">
          <div className="section-heading">
            <div><h2>Buying and <em>delivery</em></h2></div>
          </div>
          <div className="buyer-questions">
            {buyerQuestions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="cta-section">
          <div className="eyebrow">YOUR NEXT CHAPTER</div>
          <h2>Let's find the one<br />that feels <em>right.</em></h2>
          <p>Have a vehicle in mind or need a little direction? Start a conversation with us.</p>
          <button className="light-btn" onClick={() => openEnquiry()}>Start an enquiry <ArrowUpRight size={17}/></button>
        </section>
      </main>
      <footer className="site-footer">
        <div className="footer-top">
          <a className="text-link" href="/customer">{member ? 'Customer Dashboard' : 'Customer login'} <ArrowUpRight size={15} /></a>
          <button className="primary-btn" onClick={() => openEnquiry()}>Make an enquiry <ArrowUpRight size={16} /></button>
        </div>
        {business && <div className="business-contact">
          <a href={'mailto:'+business.email}>{business.email}</a>
          {business.phone && <a href={'tel:'+business.phone}>{business.phone}</a>}
          {business.whatsapp && <a href={'https://wa.me/'+whatsapp()}>WhatsApp</a>}
          {business.address && <span>{business.address}</span>}
          {business.hours && <span>{business.hours} (WAT)</span>}
          {business.delivery && <span className="delivery-note"><strong>Collection and delivery</strong>{business.delivery}</span>}
        </div>}
        <nav className="policy-links" aria-label="Customer information"><a href="/privacy">Privacy notice</a><a href="/terms">Terms of use</a></nav>
        <div className="footer-bottom" id="contact"><span>© {new Date().getFullYear()} Dennis Automobiles. All rights reserved.</span><span>Serving Oyo · Lagos · Ogun</span></div>
      </footer>
      <VehicleModal vehicle={selected} onClose={() => setSelected(null)} onEnquire={openEnquiry} />
      <EnquiryModal open={enquiry} onClose={() => {setEnquiry(false);setEnquiryVehicle(null)}} vehicle={enquiryVehicle} />
    </>
  )
}