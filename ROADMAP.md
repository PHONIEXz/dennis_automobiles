# Dennis Automobiles — project development roadmap

**In progress · Milestone 3.5 — Catalogue and buyer experience.** Milestone 03 content verification continues alongside Milestone 04 backend planning. The additions below are approved scope for development.

## Business and product

Dennis Automobiles manages its own inventory and customer transactions. Customers in Lagos, Oyo and Ogun will be able to discover vehicles, enquire, purchase and arrange garage collection or home delivery. Nationwide expansion is a longer-term goal. Visitors see a limited preview. Customers sign in for the full catalogue and personalised services, and eligible returning customers may request reservations.

## Design and technology

The client reviewed the first prototype and asked for a more colourful site. Keep the uncluttered layouts and use the logo’s green, silver and charcoal for the next design review. The earlier draft used cobalt blue (#2457F5), signal orange (#FF6B35), midnight navy (#101B33) and cloud white (#F7F9FF). Confirm the spelling of the brand before launch: the artwork reads “Dennis Automobile” and the site uses “Dennis Automobiles”.

| Area | Current or proposed choices |
|---|---|
| Frontend | HTML5, CSS3, JavaScript, React, Vite and Lucide React |
| Proposed API | Node.js, Express, REST, Zod validation and bcrypt password hashing |
| Proposed database | Prisma ORM and Turso, subject to compatibility testing |
| Development and hosting | Visual Studio Code, Git, GitHub, Git Bash, Windows PowerShell, external 640 GB SSD and Vercel |
| Proposed domain | dennisautos.com.ng |

## Delivery milestones

| Milestone | Status | Deliverables |
|---|---|---|
| 01 · Foundation | Completed | Established the dealership model, requirements and frontend stack. Delivered the first responsive catalogue with search, filtering, vehicle details and an enquiry interface. Created the repository and deployed the prototype. |
| 02 · Visual identity | Completed | Brought the Version 1 design into Version 2 for review. Integrated the transparent logo and favicon, updated navigation and footer, and tested mobile and desktop widths. Applied the logo palette and added collections with “See more”. Approved after phone review and merged into Version 2 main. |
| 03 · Nigerian localisation | In progress | Use Nigerian English, naira prices, local telephone formats and vehicle-specific WhatsApp enquiries. Support state filters and Brand New, Foreign Used and Locally Used classifications. Add authentic vehicle photos, collection and delivery details, and optimise images for mobile data. |
| 3.5 · Catalogue and buyer experience | In progress | Build the catalogue, shareable vehicle pages, sourcing requests, comparison and inspection flows. Review the customer and staff experience on phones and desktops. |
| 04 · Backend and database | Design started | Design the REST API, test Prisma with Turso, configure persistent vehicle, customer and enquiry records, select image storage and implement server-side validation and error handling. |
| 05 · Customer accounts | Pending | Registration, login, password hashing and recovery, session management, profiles, saved vehicles and enquiry, purchase and reservation history. |
| 06 · Administration | Pending | Give authorised staff tools for listings, availability, pricing, customers, enquiries, reservations, sales, deliveries and analytics. Define business and technical roles, enforce access controls and record administrative activity. |
| 07 · Reservations and fulfilment | Pending | Verify prior dealership use and eligibility. Staff approve or reject requests. Enforce a maximum 30-day reservation, expire holds and update availability. Support garage collection, home delivery, order tracking and notifications. |
| 08 · Payments | Deferred | Once core operations are tested, select a provider and establish policies. Implement deposits, full payments, verification, transaction records, receipts and refunds. Test payment security and processing. |
| 09 · Security and quality | Pending | Review account, API, database and admin security. Validate inputs, apply rate limits, assess vulnerabilities, test backups and monitor errors. Check accessibility, performance, mobile and cross-browser behaviour and SEO. Prepare privacy and terms documents and review applicable Nigerian data protection requirements. |
| 10 · Production launch | Pending | Register and configure the domain. Deploy the production database and backend, upload verified inventory, configure administrators, train the owner and complete acceptance testing. Obtain client approval, launch, monitor and maintain the service. |

## Milestone 3.5 · Delivery checklist

**Merged into main** — [Catalogue and sourcing requests #4](https://github.com/PHONIEXz/dennis_automobiles/pull/4), [buyer tools #5](https://github.com/PHONIEXz/dennis_automobiles/pull/5) and [customer access #6](https://github.com/PHONIEXz/dennis_automobiles/pull/6).

- [x] Dedicated catalogue, state and naira budget filters, local search terms, shareable vehicle pages, WhatsApp sharing and saved vehicles.
- [x] Sample sourcing request with prefilled preferences, review, editing and a local reference.
- [x] Two-vehicle comparison, price difference, recent history and inspection request and cancellation in the current tab.

### Revised customer access journey

The deployed frontend uses sample vehicles and a shared demo code. Real accounts and private inventory require server-side enforcement.

- [x] Guest preview with three featured cars, service areas and a buying guide. “View more cars” opens signup and selecting a vehicle opens login. The demo returns buyers to the intended destination.
- [x] Centred signup and login layouts with the full logo, tested at phone, tablet and desktop widths. Demo signup, login and logout have been exercised.
- [x] Personalised customer home with inventory, search, condition collections, buyer tools and “View Dashboard”. Staff access is separate.

- [ ] Milestones 04–05 · Enforce customer access on all full inventory, detail and booking routes and APIs, including shared links. Verify guest, signed-in, expired-session and sign-out behaviour. Staff routes require separate authorisation. Rate-limit inspection requests and prevent duplicate submissions. Retain the returning-customer eligibility rule for reservations.

### Orders and reservations · Version 2

- [x] Approved frontend preview. Wider search and a single filter menu, direct ordering, delivery or collection selection and My Orders.
- [x] Returning-customer demo. Review a 1–30 day reservation request, view its reference and cancel it. No live holds or charges.
- [x] Customer overview approved and merged in PR #8. Latest order, pending requests, cancellations and links to histories.
- [x] Customer dashboard extension approved and merged in PR #9. Larger mobile text, order tracking, sample approved hold countdown, in-app notifications, profile and delivery address, downloadable confirmations and sample receipts, and dealership support.
- [ ] Connect verified contact details, secure profile storage, staff status events and approval timestamps before launch. Issue payment receipts only after verified payment in Milestone 08.
- [ ] Administrator review in progress. Test a separate sample dashboard for order confirmation, collection and delivery, reservation eligibility, approval and expiry, inventory status, customer history, enquiries, sourcing, inspections, support and activity logs. Keep staff access closed until authentication is ready.
- [ ] Milestone 06. Separate business and technical permissions, connect customer notifications and real queues, protect audit records and verify payment before releasing vehicles or issuing receipts.
- [ ] Milestones 04–07. Replace tab storage with authenticated records, enforce eligibility and availability, and connect approvals, expiry and fulfilment to customer updates.

### Remaining frontend work before Milestone 04 implementation

Start with catalogue discovery. Use labelled samples to review each flow while dealership content is being verified.

- [ ] Catalogue discovery. Turn the existing price filters into browseable collections under ₦10m, ₦20m and ₦50m with counts where stock permits, recent arrivals, first cars, family, executive, luxury and fuel-efficient collections. Add town where supplied, year range, fuel and transmission filters. Restore scroll position with search and filters.
- [ ] Listing detail. Support multi-image galleries, optional video, engine, drivetrain, sourced consumption, inspection findings, known faults, service and ownership history, document status, fee breakdown and fulfilment information. Show unverified fields explicitly. Demonstrate Available, Reserved and Sold with alternatives and sourcing links.
- [ ] Request workflow. Add consent to follow up, demonstrate duplicate-safe retry and model staff assignment, next follow-up, status changes, suitable matches, buyer refinement and closure with sample data. Show the handoff from a proposed match to inspection. Provide a separate staff preview with sample records for this walkthrough. The deployed /admin route currently shows a staff sign-in placeholder.
- [ ] Final walkthrough. Test the complete buyer and staff journeys on mobile and desktop, including shared links, keyboard use, slow image loads, loading, empty, error and retry states. Record review outcomes.

Keep verified photography, listings, contact channels and local service terms tracked under Milestone 03. Persistent records, actual notifications and staff permissions remain in the backend and account milestones.

## Milestone 3.5 · Catalogue and buyer experience

### 1. Help Nigerian buyers find a vehicle

Keep the homepage as the public entry point. Give the full catalogue its own page and preserve search, filters and position when buyers return from a vehicle page.

- Offer collections under ₦10 million, ₦20 million and ₦50 million where stock permits. Show how many available listings match each budget.
- Browse by manufacturer, recent arrivals, affordable first cars, family vehicles, executive and luxury models, and fuel-efficient vehicles. Agree on the selection criteria with the dealership.
- Let buyers choose Lagos, Oyo or Ogun and narrow by town where supplied. Combine location with make, model, year range, budget, body type, condition, fuel and transmission.
- Use Nigerian English, naira, local phone formats and authentic local photography. Keep Brand New, Foreign Used (Tokunbo) and Locally Used (Nigerian Used) searchable. Optimise images for mobile data and load video on demand.

### 2. Give every vehicle a shareable page

| Buyer question | Information and actions |
|---|---|
| What is the exact vehicle? | Make, model, year, trim, body type, condition, mileage and location. |
| What will it cost to run? | Engine capacity, fuel type, transmission, drivetrain and estimated fuel consumption with units and source when available. |
| What has been checked? | Ownership and service history, customs and registration status, inspection date, findings and known faults. Mark unconfirmed details clearly. |
| Can I see it? | Gallery with exterior, interior, dashboard and engine photos, a walkaround video where available and an inspection booking request. |
| What will I pay? | Naira asking price, itemised extra charges, collection location and delivery options. Explain which costs require a quote. |
| Is it available? | Show Available, Reserved or Sold. Offer relevant alternatives and a sourcing request when unavailable. |

Prioritise side-by-side comparison, recently viewed vehicles, saving favourites and WhatsApp sharing of the exact listing. Include direct enquiries and inspection scheduling with a preferred date, location and contact channel. Show when an appointment is awaiting dealership confirmation.

### 3. Request a Vehicle — priority workflow

A buyer looking for a 2015 Toyota Corolla with a ₦12 million budget should be able to continue even if there are no matching cars.

1. Place **Request a Vehicle** on the catalogue, empty results and unavailable listings. Carry over the buyer’s filters and allow changes.
2. Ask for make and model or body type, preferred years and condition, maximum naira budget, state or town, must-have features, timing and preferred contact method. Let buyers indicate where they are flexible.
3. Let the buyer review the request, provide contact details and consent to follow-up. After successful storage, return a reference and explain what happens next. Preserve entered details on failure and prevent duplicates on retry.
4. Route the request to the sales team. Assign a staff member, record the next follow-up and track progress through received, sourcing, match proposed and closed. Record the outcome, including cases where no match is found.
5. Share suitable listings with the buyer and let them request an inspection or refine their requirements. A sourcing request carries no reservation or payment commitment. The returning-customer rule applies to reservations.

### 4. Review before connecting live services

Use sample records for the first walkthrough. Test a successful search, a search with no matches, a sourcing request, a comparison, a shared link and an inspection request on phone and desktop. Check loading, empty, error and retry states, keyboard navigation and image loading on slow connections. Review customer and administrator screens together.

## Delivery after the frontend review

| Stage | Work to connect |
|---|---|
| 04 · Backend | Persist listings, media, vehicle requests, inspection appointments and follow-up history. Validate inputs, protect contact details and test duplicate submissions. Evaluate Prisma with Turso and compare PostgreSQL for concurrent reservations, reporting and operating cost. |
| 05 · Customer area | Profile, saved and recently viewed vehicles, comparison, enquiries, sourcing progress, inspections, reservations, purchase history, delivery tracking, notifications, account security and support. Require a customer session for full browsing. |
| 06 · Staff area | Business owners oversee revenue, approvals and staff. Sales administrators handle inventory, customers, sourcing, inspections and reservations. Technical administrators manage configuration, security and maintenance. Enforce permissions on the server and log administrative actions. |
| 06 · Reporting | Track available stock and its value, monthly sales and revenue, most viewed listings, requested brands, outstanding enquiries and sourcing requests, scheduled inspections, expiring holds, pending deliveries and customer growth. |
| 07 · Fulfilment | Connect approved reservations, collection scheduling and delivery tracking. Retain the 30-day maximum for eligible returning customers. |

**Medium priority** — Add opt-in price-drop alerts, trade-in requests and a delivery cost estimator once the dealership confirms its policies and rates.

**Future** — Add a financing calculator when the business can provide loan terms, rates and fees. Payment integration remains deferred until the core workflows are tested.

## Current delivery and immediate priorities

Version 2 is the continuing project. Version 1 supplied the redesign reference. The owner plans to retire it separately. [Version 2 deployment](https://dennisautomobiles.vercel.app/) · [Original design review](https://github.com/PHONIEXz/dennis_automobiles/pull/1) · [Version 1 reference](https://github.com/PHONIEXz/dennis-automobiles-vibrant)

The cloud Vite build passed and the branding preview was tested at 320, 390, 768 and 1440 pixels. The reported Vite issue concerns the local development machine. Verify dependency installation and the build there. [Transparent logo](public/dennis-logo.webp) · [Favicon](public/dennis-icon.svg)

The deployed frontend includes state and naira budget filters, search aliases for Tokunbo and Nigerian Used, clearer vehicle details and a buying and delivery guide. It uses sample inventory and smaller catalogue images. The enquiry interface accepts Nigerian phone formats and supports a vehicle-specific WhatsApp link once an official number is configured.

Before completing Milestone 03, confirm dealership email, WhatsApp, garage address, service areas and fees. Add verified listings, real photography, ownership and condition details and availability. Test actual enquiry receipt and review the content with the owner.

## Earlier progress estimates supplied by the project owner

| Workstream | Estimate |
|---|---:|
| Project planning | 100% |
| Development environment | 100% |
| Frontend and visual identity | 70% |
| Nigerian localisation | 30% |
| Backend development | 0% |
| Customer authentication | 0% |
| Administrative dashboard | 0% |
| Reservations and fulfilment | 0% |
| Payment infrastructure | 0% |
| Production readiness | 0% |

The owner’s overall estimate is 25%. Individual workstream percentages describe progress within each area.

## Open decisions and operating principles

Confirm sourcing responsibilities, inspection procedures, trade-in policy, staff ownership of daily updates and the annual hosting and maintenance budget. Confirm database architecture, backend hosting, image storage, payment provider and operating costs. Agree on returning-customer eligibility details, cancellation rules, delivery charges and service policies. Obtain verified inventory, register the domain and set the launch date.

Keep implementation simple, mobile-first, accessible and maintainable. Design for security, privacy and Nigerian market needs. Keep frontend and backend responsibilities clear, preserve milestones in version control and test before production deployment.

## Longer-term opportunities

Consider nationwide delivery, automated customer communication, personalised recommendations, financing partnerships and a dedicated mobile app as dealership demand grows.

## Internal page design preview

The public landing page introduces the dealership and a limited selection. The customer area previews saved vehicles, enquiries and reservations. The administration prototype exists in the codebase. The staff entry point currently shows a placeholder. Shortlists are stored in the current browser. Account-backed history, server-side staff access and live management belong to Milestones 05–07.

## Milestone 04 · First backend delivery

The public landing page and internal page layouts have been reviewed. Use cool green, blue, silver and charcoal for the main interface. Keep cream out of page backgrounds, banners and dashboard cards. Carry forward verified dealership content and contacts as they become available.

1. Prove the proposed Prisma and Turso setup with a disposable database. Apply a migration, create and read a sample vehicle, and verify that a failed write leaves no partial records. Document the local and hosted connection settings before choosing the production database.
2. Store vehicle records with separate listing status, condition and state fields. Use whole naira amounts and a stable listing ID. Store enquiry records separately with an optional vehicle reference and contact details supplied by the sender.
3. Deliver an authenticated customer inventory API with search, condition, state, body type, maximum price, sorting and pagination. Expose only teaser fields through a separate public endpoint. Keep full records out of public bundles. Enforce session and role checks on the server.
4. Add enquiry submission with server-side validation and clear feedback. Verify persistence and error handling on the preview deployment. Staff viewing and editing of private enquiries will require server-side access controls as part of the administrator milestone.

## Milestone 3.5 · Merged buyer tools

Compare two sample vehicles side by side, including the naira price difference. The catalogue and customer area show the last eight distinct listings viewed in the current tab. Each listing accepts a preferred inspection date, morning or afternoon in WAT, an area and a contact preference. The demo supports review and cancellation in the same tab. Live scheduling, contact delivery and staff confirmation depend on the backend.
