import {policyVersion} from '../../backend/src/order-policy'
import {business} from '../inventory'
import './policies.css'

const privacy=[
  ['Information we use', 'Dennis Automobiles uses your name, email and sign-in details to manage your account. If you use Google, we receive a Google account identifier, name and verified email. For email sign-in, we store a password hash. Essential cookies keep you signed in and help secure sign-in requests.'],
  ['Your requests and activity', 'We use the contact details, preferences, messages, appointment details and delivery address you provide to answer questions and arrange services. We save favourites, your eight most recently viewed vehicles, notification read status and order history across devices. We count vehicle views to understand demand. Do not send passwords, authenticator codes or payment details in messages.'],
  ['Order conversations', 'We record the accepted policy version, acceptance time and order messages. Only you and the dealership have access through your dashboards. WhatsApp contact by the dealership is optional. Opening a WhatsApp link shares the destination number and a draft with WhatsApp. Review the draft before sending. External conversations are not synced to your dashboard.'],
  ['Who handles your information', 'The dealership owner can review requests and activity needed to provide these services. Vercel hosts the website, Turso stores records, Cloudflare R2 stores vehicle photos and Google provides email delivery and optional sign-in. These providers may process data outside Nigeria. Opening WhatsApp takes you to a separate service with its own privacy practices.'],
  ['Storage and deletion', 'We use your information to respond to your requests, manage orders and protect accounts. A fixed deletion schedule for closed requests has not been set. You can clear recent views or request account deletion under Security. Finish or cancel active requests, orders, reservations and upcoming inspections first. Deletion removes the account and linked conversations. Completed sales retain vehicle, value and date information without account contact details. Audit logs and backup copies can remain.'],
  ['Your choices', 'Use Profile to update contact details and Security to manage sessions. To request access, correction or deletion, raise an objection or ask about how your data is handled, contact the dealership below. You can also raise a complaint with the Nigeria Data Protection Commission.']
]
const terms=[
  ['Vehicle listings', 'Illustrations and listings marked Sample are for comparison and sourcing enquiries only. For dealership stock, confirm the current price, availability, condition and documents with the dealership before making a commitment. Prices are in Nigerian naira.'],
  ['Enquiries and sourcing', 'Use accurate contact details and keep your account secure. A sourcing request tells us what to look for and how to contact you. It does not guarantee a match or reserve a car. Follow progress and reply to enquiries in your dashboard.'],
  ['Inspections', 'Request a preferred date, area and time in West Africa Time. Wait for confirmation and agree on the exact meeting place before travelling. Cancel a future appointment from Inspections if your plans change.'],
  ['Reservations and cancellations', 'All signed-in buyers can request a hold of 1 to 30 days. A request does not hold the vehicle until the dealership approves it. Check the expiry time in Reservations. The hold ends automatically at expiry. Cancel pending requests or release an active hold in the dashboard. Contact the dealership to cancel an approved order.'],
  ['Purchase requests and messages', 'Submit only genuine purchase requests with accurate contact information. Use enquiries for general questions. Order messages are for agreeing inspection, pricing and handover details with the dealership. We limit repeated requests and messages. Messaging closes when the order is cancelled, declined or completed. Use support for any further help.'],
  ['Orders, collection and delivery', 'An order request is subject to dealership approval. A downloadable order confirmation does not prove payment or transfer ownership. There is no online payment facility. Confirm the collection slot or agree on delivery coverage, timing and any charges directly with the dealership. Track updates in Orders.']
]

export default function Policies({isPrivacy}) {
  const rows=isPrivacy?privacy:terms
  return <main className="policies">
    <a href="/">← Dennis Automobiles</a>
    <h1>{isPrivacy?'Privacy notice':'Terms of use'}</h1>
    <p>Order policy version · {policyVersion}</p>
    <nav aria-label="Customer information">
      <a href="/privacy" aria-current={isPrivacy?'page':undefined}>Privacy</a>
      <a href="/terms" aria-current={!isPrivacy?'page':undefined}>Terms and services</a>
    </nav>
    {rows.map(([title,body])=><section key={title}><h2>{title}</h2><p>{body}</p></section>)}
    {!isPrivacy && business?.delivery && <section><h2>Collection and delivery</h2><p style={{whiteSpace:"pre-line",overflowWrap:"anywhere"}}>{business.delivery}</p></section>}
    <section><h2>Contact the dealership</h2>
      {business?.email && <a href={'mailto:'+business.email}>{business.email}</a>}
      {business?.address && <p>{business.address}</p>}
      <p><a href="/customer?section=support">Open dashboard support →</a></p>
    </section>
  </main>
}
