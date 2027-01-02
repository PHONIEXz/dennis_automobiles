# Dennis Automobiles — project development roadmap

**Milestone 3.5 complete for the sample frontend.** Milestone 04 is underway. See the [backend setup and tests](backend/README.md). Milestone 03 content verification continues alongside it.

## Business and product

Dennis Automobiles manages its own inventory and customer transactions. Customers in Lagos, Oyo and Ogun will be able to discover vehicles, enquire, purchase and arrange garage collection or home delivery. Nationwide expansion is a longer-term goal. Visitors see a limited preview. Customers sign in for the full catalogue and personalised services, and all signed-in customers may request reservations.

## Design and technology

The client reviewed the first prototype and asked for a more colourful site. Keep the uncluttered layouts and use the logo’s green, silver and charcoal for the next design review. The earlier draft used cobalt blue (#2457F5), signal orange (#FF6B35), midnight navy (#101B33) and cloud white (#F7F9FF). Confirm the spelling of the brand before launch: the artwork reads “Dennis Automobile” and the site uses “Dennis Automobiles”.

| Area | Current or proposed choices |
|---|---|
| Frontend | HTML5, CSS3, JavaScript, React, Vite and Lucide React |
| API foundation | Node.js, Express and Zod. REST resources and Argon2id password hashing |
| Database | Prisma with local libSQL and hosted Turso sandbox verified. Production selection pending |
| Development and hosting | Visual Studio Code, Git, GitHub, Git Bash, Windows PowerShell, external 640 GB SSD and Vercel |
| Proposed domain | dennisautos.com.ng |

## Delivery milestones

| Milestone | Status | Deliverables |
|---|---|---|
| 01 · Foundation | Completed | Established the dealership model, requirements and frontend stack. Delivered the first responsive catalogue with search, filtering, vehicle details and an enquiry interface. Created the repository and deployed the prototype. |
| 02 · Visual identity | Completed | Brought the Version 1 design into Version 2 for review. Integrated the transparent logo and favicon, updated navigation and footer, and tested mobile and desktop widths. Applied the logo palette and added collections with “See more”. Approved after phone review and merged into Version 2 main. |
| 03 · Nigerian localisation | In progress | Use Nigerian English, naira prices, local telephone formats and vehicle-specific WhatsApp enquiries. Support state filters and Brand New, Foreign Used and Locally Used classifications. Add authentic vehicle photos, collection and delivery details, and optimise images for mobile data. |
| 3.5 · Catalogue and buyer experience | Sample frontend complete | Buyer and local owner walkthroughs passed in Chromium. See the review below for scope and limitations. |
| 04 · Backend and database | In progress | Design the REST API, test Prisma with Turso, configure persistent vehicle, customer and enquiry records, select image storage and implement server-side validation and error handling. |
| 05 · Customer accounts | In progress | Registration, login, password hashing and recovery, session management, profiles, saved vehicles and enquiry, purchase and reservation history. |
| 06 · Administration | In progress | Separate owner app for inventory, pricing, customers, enquiries, inspections, sourcing, orders, reservations, fulfilment, support, analytics, finances, settings and audit history. |
| 07 · Reservations and fulfilment | Implemented | Allow all signed-in customers to request a hold. The owner approves or rejects requests. Enforce a maximum 30-day reservation, expire holds and update availability. Support garage collection, home delivery, order tracking and notifications. |
| 08 · Payments | Deferred | Once core operations are tested, select a provider and establish policies. Implement deposits, full payments, verification, transaction records, receipts and refunds. Test payment security and processing. |
| 09 · Security and quality | In progress | Review account, API, database and admin security. Validate inputs, apply rate limits, assess vulnerabilities, test backups and monitor errors. Check accessibility, performance, mobile and cross-browser behaviour and SEO. Prepare privacy and terms documents and review applicable Nigerian data protection requirements. |
| 10 · Production launch | Pending | Register and configure the domain. Deploy the production database and backend, upload verified inventory, configure administrators, train the owner and complete acceptance testing. Obtain client approval, launch, monitor and maintain the service. |

## Milestone 3.5 · Delivery checklist

**Merged into main** — [Catalogue and sourcing requests #4](https://github.com/PHONIEXz/dennis_automobiles/pull/4), [buyer tools #5](https://github.com/PHONIEXz/dennis_automobiles/pull/5) and [customer access #6](https://github.com/PHONIEXz/dennis_automobiles/pull/6).

- [x] Dedicated catalogue, state and naira budget filters, local search terms, shareable vehicle pages, WhatsApp sharing and saved vehicles.
- [x] Sample sourcing request with prefilled preferences, review, editing and a local reference.
- [x] Two-vehicle comparison, price difference, recent history and inspection request and cancellation in the current tab.

### Revised customer access journey

The deployed frontend uses sample vehicles and a shared demo code. Real accounts and private inventory require server-side enforcement.

- [x] Guest preview with three featured cars, service areas and a buying guide. “View more cars” opens signup and selecting a vehicle opens login. The demo returns buyers to the intended destination.
- [x] Centred signup and login layouts without repeated logos, tested at phone, tablet and desktop widths. Demo signup, login and logout have been exercised.
- [x] One logo in the landing page header. The welcome banner offers Full Catalogue and Customer Dashboard. Orders, Saved, comparison and vehicle requests remain accessible through those pages.
- [x] Responsive mint and blue catalogue with grouped Catalogue, Orders and Saved navigation. Three columns on desktop, two on tablets and one on phones.

- [ ] Milestones 04–05 · Enforce customer access on all full inventory, detail and booking routes and APIs, including shared links. Verify guest, signed-in, expired-session and sign-out behaviour. Owner routes require separate authorisation. Rate-limit inspection requests and prevent duplicate submissions. Retain the returning-customer eligibility rule for reservations.

### Orders and reservations · Version 2

- [x] Approved frontend preview. Wider search and a single filter menu, direct ordering, delivery or collection selection and My Orders.
- [x] Returning-customer demo. Review a 1–30 day reservation request, view its reference and cancel it. No live holds or charges.
- [x] Customer overview approved and merged in PR #8. Latest order, pending requests, cancellations and links to histories.
- [x] Customer dashboard extension approved and merged in PR #9. Larger mobile text, order tracking, sample approved hold countdown, in-app notifications, profile and delivery address, downloadable confirmations and sample receipts, and dealership support.
- [ ] Connect verified contact details, secure profile storage, owner status events and approval timestamps before launch. Issue payment receipts only after verified payment in Milestone 08.
- [x] [PR #10](https://github.com/PHONIEXz/dennis_automobiles/pull/10) merged. The separate owner prototype covers the business overview, inbox, inspections, reservations, orders, handovers, inventory status, customers and activity. It uses fictional data. The customer build excludes both admin routes.
- [x] Adjusted mobile reading text to 12px across both builds. Form fields retain 16px. Checked phone layouts at 320, 360 and 390 pixels.
- [x] Owner prototype. Add, edit, hide, remove and restore sample listings, manage six photos and prices, and review daily inspections and expiring holds. Changes stay in the preview tab.
- [ ] Milestone 06. Replace sample records with secure owner-managed listings, persistent photo storage, customer catalogue synchronisation, editable business settings and live reporting. Financial verification and receipts depend on Milestone 08.
- [ ] Hosted owner inventory acceptance test. Start with no samples. From the owner dashboard create a vehicle, upload and replace labelled front, side, rear, interior, dashboard and engine photos, preview and publish. Verify the same card, Featured Vehicles layout and detail gallery on mobile and desktop after reload. Remove the listing and confirm no sample images or cars return. Keep sample data out of live inventory.
- [ ] Before deploying dennis-automobiles-owner, require MFA and verify the sole owner identity server-side on every protected page and API. Deny customer sessions, test recovery and revocation, protect audit records and verify payment before release or receipts.
- [ ] Milestones 04–07. Replace tab storage with authenticated records, enforce eligibility and availability, and connect approvals, expiry and fulfilment to customer updates.

### Milestone 3.5 walkthrough and review results

Nine sample listings start at ₦8.5m. Seven are available, one reserved and one sold. Available budget counts are one below ₦10m, two below ₦20m and four below ₦50m.

- [x] Catalogue discovery frontend. Counted collections, combined make, model, state, town, year range, budget, body, condition, fuel and transmission filters. Preserve searches and scroll position. Pass preferences to vehicle requests. Tested at 320, 390 and 1280 pixels.
- [x] Six views for each of nine sample vehicles. Front, side, rear, interior, dashboard and engine illustrations are labelled with the model year and example configuration. The verification checklist remains open.
- [x] Listing detail frontend. All nine samples show engine, drivetrain, fuel consumption with sources (Edmunds or YallaMotor), ownership and service history, inspection findings, faults and document status. Available cars include estimated processing and delivery costs. Review /vehicles/1 for the available GLE and its optional illustrated slideshow. Replace it with verified walkaround footage when supplied. Reserved (/vehicles/3) and Sold (/vehicles/5) block ordering, reservations and inspections and offer alternatives and prefilled sourcing. Browser checks covered all nine pages at 320–1440px, availability rules, delivery calculations and playback. Records and charges are illustrative.
- [x] Advanced Request a Vehicle frontend. Review preferences, consent to follow-up and simulate a lost confirmation with a duplicate-safe retry. In Customer Dashboard → Requests, simulate follow-up, review matches, refine under the same reference, request an inspection or close the case. Try Toyota Corolla in Lagos at ₦12m with any year, then refine to 2015 for no match. In the separate local owner Inbox, use RQ-014 to schedule WAT follow-up, share a sample proposal, resume sourcing or close. The two demos use independent tab storage. Phone numbers are discarded. Server-side routing, consent records, notifications and shared status updates await the backend.
- [x] Final sample walkthrough. Both Vite builds passed. Chromium checks covered 320, 390 and 1440 CSS pixels. All nine listing layouts were also checked at 768 and 820 pixels.

#### Review evidence

| Area | Result |
| --- | --- |
| Buyer access and discovery | Checked the guest page, invalid code, login through a shared vehicle URL, signup, successful and empty searches, filters, saved and recent vehicles, comparison and request prefill. |
| Vehicle and fulfilment | Checked availability restrictions, alternatives, sample playback and fees, a 30-day reservation and cancellation, first-time buyer restriction and garage collection order. |
| Sourcing | Tested required consent, interrupted confirmation, single-record retry, matches, inspection handoff, refinement, no match and closure. |
| Local owner preview | Tested inventory changes, sourcing follow-up and proposals, reservation approval, order preparation, collection, inspection scheduling and activity history. The owner build remains isolated from public hosting. |
| Recovery and keyboard | Added loading and retry controls for interrupted gallery images. Restored keyboard focus after gallery navigation and filter dismissal. Tested Enter, arrows, Tab and Escape. |
| Account changes | Scoped saved vehicles, recent history, inspections and requests by demo email. Old shared entries stay unread because their owner is unknown. This separation is for the demo only. |

Repeat the [buyer regression checks](qa/walkthrough.py) with Python Playwright and Chromium installed. Run `npm run build`, start `npm run preview` and run `python qa/walkthrough.py` in another terminal. Set PREVIEW_URL if the port differs from 4173.

These checks used Chromium viewport emulation and sample records. Physical phones, Safari, cross-browser testing, real inventory and authenticated buyer-to-owner synchronisation still need verification before launch. Backend work is tracked below.

### Milestone 03 content checks continuing alongside development

- [ ] Milestone 03 content verification. Confirm sample towns and curated groups with the owner, including actual arrival dates and fuel economy evidence. Current samples are all petrol automatics.
- [ ] Before launch, replace all AI illustrations with dated dealership photos matched to the actual VIN, trim and engine.

Keep verified photography, listings, contact channels and local service terms tracked under Milestone 03. Persistent records, actual notifications and owner permissions remain in the backend and account milestones.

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
4. Route the request to the owner for follow-up, sourcing, matching and closure.
5. Share suitable listings with the buyer and let them request an inspection or refine their requirements. A sourcing request carries no reservation or payment commitment.

### 4. Review before connecting live services

The sample walkthrough is recorded above. Repeat these journeys with real API responses, slow networks and separate authorised sessions after backend integration.

## Delivery after the frontend review

| Stage | Work to connect |
|---|---|
| 04 · Backend | Persist listings, media, vehicle requests, inspection appointments and follow-up history. Validate inputs, protect contact details and test duplicate submissions. Evaluate Prisma with Turso and compare PostgreSQL for concurrent reservations, reporting and operating cost. |
| 05 · Customer area | Profile, saved and recently viewed vehicles, comparison, enquiries, sourcing progress, inspections, reservations, purchase history, delivery tracking, notifications, account security and support. Require a customer session for full browsing. |
| 06 · Owner dashboard | One client-owned account controls all dealership operations. No additional accounts, invitations or public registration. |
| 06 · Reporting | Track available stock and its value, monthly sales and revenue, most viewed listings, requested brands, outstanding enquiries and sourcing requests, scheduled inspections, expiring holds, pending deliveries and customer growth. |
| 07 · Fulfilment | Connect approved reservations, collection scheduling and delivery tracking. Retain the 30-day maximum for all signed-in customers. |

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

Confirm sourcing responsibilities, inspection procedures, trade-in policy, owner oversight of daily updates and the annual hosting and maintenance budget. Confirm database architecture, backend hosting, image storage, payment provider and operating costs. Agree on returning-customer eligibility details, cancellation rules, delivery charges and service policies. Obtain verified inventory, register the domain and set the launch date.

Keep implementation simple, mobile-first, accessible and maintainable. Design for security, privacy and Nigerian market needs. Keep frontend and backend responsibilities clear, preserve milestones in version control and test before production deployment.

## Longer-term opportunities

Consider nationwide delivery, automated customer communication, personalised recommendations, financing partnerships and a dedicated mobile app as dealership demand grows.

## Internal page design preview

The customer site has no administration routes in the revised build. The separate owner dashboard uses fictional local records until secure access and backend integration are complete.

## Milestone 04 · First backend delivery

The public landing page and internal page layouts have been reviewed. Use cool green, blue, silver and charcoal for the main interface. Keep cream out of page backgrounds, banners and dashboard cards. Carry forward verified dealership content and contacts as they become available.

- [x] Independent Express service with configuration validation, health and readiness checks. Customer and owner demos remain separate.
- [x] Initial Prisma schema and migration for customers, listings, media, enquiries, sourcing requests, follow-up events, proposals and inspections. Separate listing status, condition and state. Whole-naira prices and optional enquiry links.
- [x] Local Prisma 6.19.2 and libSQL adapter checks passed on Node 24. Verified migration and repeat deployment, schema alignment, create and read after reconnect, invalid references, duplicate rejection, rollback and inspection linkage. Both local test cases passed.
- [x] Rehearsed the hosted probe locally. Four local checks passed. The failure-path test simulates two committed drafts and verifies cleanup removes both while preserving unrelated inventory.
- [x] Configure [Turso sandbox compatibility](https://github.com/PHONIEXz/dennis_automobiles/actions/workflows/turso.yml) for manual runs on main. The repository secret TEST_TURSO_TOKEN is scoped to the test step. See the [run instructions](backend/README.md#hosted-sandbox).
- [x] [Hosted Turso sandbox verification passed](https://github.com/PHONIEXz/dennis_automobiles/actions/runs/52883178935). All four workflow tests passed with no skips. Confirmed eight tables, draft persistence across clients, duplicate rejection, transaction rollback and cleanup. [PR #29](https://github.com/PHONIEXz/dennis_automobiles/pull/29) handles the hosted SQLite uniqueness error alongside local Prisma P2002. The local backend suite passed 20 checks.
- [ ] Validate the application endpoints on a hosted preview after secure session integration. Evaluate concurrent holds, backup restoration and operating costs before selecting production storage.
- [x] [Local inventory REST API](backend/README.md#local-inventory-api). Nine repeatable sample listings, six public previews, protected listing and detail reads, combined filters, whole-naira ranges, sorting and stable pagination. Server-side local bearer grants distinguish customers and the owner. Owner status changes reject stale writes.
- [x] Local HTTP regression checks cover field limits, access denial, expiry, unpublished inventory, price boundaries, paging, invalid queries, media and availability transitions.

- [x] [Local customer enquiry API](backend/README.md#local-customer-enquiries). General and listing-specific enquiries, email and Nigerian phone validation, customer-scoped history, owner inbox and resolve or reopen actions. Verified persistence after reconnecting, duplicate-safe retries with a UUID key, field validation, private listing exclusion and account isolation. The live form still uses email drafts.

- [x] [Vehicle sourcing REST API](backend/README.md#local-vehicle-sourcing) on local libSQL. Customer consent, scoped requests, UUID retries, refinement, scheduled follow-up, candidate search, proposals, event history and closure. Local tests cover privacy, validation, duplicate handling, availability, persistence and transitions.
- [x] Customer dashboard redesign. Full-width workspace with desktop side navigation, mobile section selector, service shortcuts, orders, reservations, sourcing and inspections. The vehicle row prioritises saved cars, then recent views and available inventory. Verified 11 sections at 320, 390, 768, 1024 and 1440 pixels. Browser activity remains sample data.

### Next backend work

- [x] [Local account API](backend/AUTH.md). Verified registration, Argon2id login, password recovery, session expiry and revocation, sole-owner TOTP and replay protection. Static grants are isolated to tests.
- [x] [Hosted Turso authentication migration and verification](https://github.com/PHONIEXz/dennis_automobiles/actions/runs/52886578465). Four workflow tests passed with zero skips. Verified migration 0002, repeat schema checks, registration with simulated mail, inventory access, session persistence after reconnect, customer reset, owner MFA, replay rejection and logout. Express ran on the workflow runner against the test database.
- [ ] Verify live email delivery, shared throttling, audit protection and secure browser sessions before exposing protected routes. Test populated inventory filters and replace static sample imports with API calls before loading real inventory into the public site.
- [ ] Connect the enquiry form and dashboards to the API after production-grade access controls are ready. Verify submission feedback, retry handling and persistence on preview. Add rate limits and a contact retention policy before accepting real data.
- [x] [Local inspection booking API](backend/README.md#local-inspection-booking) with direct and proposal-linked requests, customer history, owner confirmation, cancellation, rate limits and retry protection.
- [x] [Persistent media storage selection](backend/MEDIA.md). Use private Cloudflare R2 Standard for the hosted pilot. Provisioning and restore tests remain pending.
- [ ] Connect the sourcing and inspection interfaces after secure session integration.

## Milestone 3.5 · Merged buyer tools

Compare two sample vehicles side by side, including the naira price difference. The catalogue and customer area show the last eight distinct listings viewed in the current tab. Each listing accepts a preferred inspection date, morning or afternoon in WAT, an area and a contact preference. The demo supports review and cancellation in the same tab. Live scheduling, contact delivery and owner confirmation depend on the backend.

### Owner-managed vehicle catalogue

- [x] [Live inventory mode](backend/MEDIA.md#activate-owner-inventory) for the owner and customer builds. MFA-protected listing writes, private R2 adapter, six ordered photo slots, drafts, preview, featured selection, price edits, availability, archive and customer synchronisation. Sample cars and reference photographs remain in demo mode only.
- [x] Local verification with disposable SQLite and S3-compatible storage. Checked owner and customer journeys at 390 and 1440 pixels from empty inventory through six photos, draft, preview, publication, featured card, authenticated gallery, changed price and rear photo, and removal. Local backend suite passed 35 tests.
- [ ] Configure and test a private Cloudflare bucket, validate backups and cleanup, deploy the API behind HTTPS on both origins, verify mail and enforce private owner hosting before switching the public site. Repeat the full journey on hosted mobile and desktop browsers.
- [x] [Turso sandbox workflow on the inventory commit](https://github.com/PHONIEXz/dennis_automobiles/actions/runs/52887734005). Migration 0003 and the existing database and authentication checks passed. Four tests passed with no skips. This workflow does not access R2.
- [x] Separate owner-live-dist from demo files and check MFA configuration, managed database and private S3 reads before production startup. Real bucket verification and private hosting remain pending.
- [x] Created private R2 Standard bucket dennis-automobiles-vehicles (WEUR). Verified managed domain disabled, no custom domains, anonymous r2.dev denial, authenticated Cloudflare API WebP upload and byte-for-byte read, deletion and empty bucket. Added a loopback owner-only hosting option with restricted routes and framing protection.
- [ ] Supply runtime S3 credentials, verify signed access from the host, enrol the sole owner and validate the private owner deployment. The connector verification does not cover application S3 access.

### Owner dashboard and customer activity

- [x] Owner inventory navigation, enquiry resolution and reopening, inspection confirmation and cancellation, sourcing follow-ups in WAT, proposals and closure. Review the latest status with Refresh. The owner host rejects customer submissions.
- [x] Live customer forms and dashboard history use the authenticated APIs with retry keys. Verified all three submission and owner update flows against a disposable local database. The private sample demo remains isolated.
- [ ] Activate the separate customer origin with authenticated API hosting, verified email delivery and a contact retention policy before accepting live customer data. Verify both roles against hosted inventory.

### Customer production authentication

- [x] Separate customer Vercel entry, origin checks, Google Identity Services popup with server-side verification, email registration, password login and recovery. Local provider simulations and session tests.
- [ ] [Customer activation](backend/CUSTOMER.md) — configure Google, SMTP, database and read-only R2 credentials, confirm retention and published listings, switch to live mode, and verify provider sign-ins and customer-to-owner delivery on the hosted site.
- [x] Added accounts mode for real customer sessions alongside sample vehicles. Verified customer submission, owner MFA, resolution, sourcing, proposals and inspection confirmation against a shared disposable database. Published vehicles alone accept real bookings.

### Customer accounts and owner directory

- [x] Customer confirmed Google sign-in. Profiles and favourites use authenticated storage. The private preview keeps its own browser data. Existing browser-only saves are not imported.
- [x] Owner customer directory with enquiry, inspection and sourcing counts. Read-only, MFA protected. Street addresses and favourites remain private.
- [x] Customer overview and notifications show current service records. Simulated checkout and reservations are confined to the preview. Sample vehicles remain labelled.
- [x] Sync the last eight vehicle views across devices, manage sessions and passwords, verify deletion by email and download approved or completed order confirmations.
- [x] Sync non-order read receipts across sessions on focus and periodic refresh.
- [x] Add counts-only retention review and an isolated local database recovery drill. See [operations](backend/OPERATIONS.md).
- [ ] Approve retention periods and holds, verify hosted Turso and R2 recovery, and record recovery time and data loss window before launch.

### Milestone 07 · Orders and reservations
- [x] Signed-in customers can request garage collection or home delivery for published, available owner inventory. Samples remain browse-only for sales. Customers can review statuses and cancel pending requests.
- [x] All signed-in customers may request reservations. Holds last 1–30 days from approval. The holder can release the car or submit an order. Approving that order converts the reservation.
- [x] Owner approval reserves the car and declines competing pending requests. Owners can release approved vehicles or complete an order after handover to mark it sold. Orders do not expire.
- [x] Expired holds release automatically on catalogue and sales access, with a daily Vercel sweep through the public preview for idle periods. Dashboard dates use Lagos time.
- [x] Garage collection. Customers can suggest a future WAT time. Owners confirm the address and appointment, reschedule, mark ready and complete handover. Only one active booking per exact collection minute. Cancellation, rescheduling and handover release the slot.
- [x] Home delivery. Owners post dispatch, estimated arrival and progress notes before confirming delivery. Tracking uses dealership updates without live GPS.
- [x] Customer dashboard notifications. The latest 100 order updates include read status shared across sessions. Order cards retain the full timeline. The dashboard refreshes on focus and every minute while visible. Payments remain out of scope.

### Milestone 06 · Owner-managed vehicle records

- [x] Add, preview, edit and clear specifications, ownership and service history, accidents, inspection findings and known faults. Details use the existing listing metadata and version checks. Price and photo edits preserve saved details.
- [x] Record dealership checks for registration, proof of ownership, customs clearance and roadworthiness. Verification requires a review date. Issues require explanatory notes. No identity documents or scans are requested. These are manual dealership assessments.
- [x] Signed-in customers see records for published vehicles and can compare engine, drivetrain and fuel consumption. Guest previews omit reports. Missing data carries no assurance of inspection or condition.

### Milestone 06 · Owner business overview

- [x] Owner-only landing page with available and reserved asking values in naira. Six Lagos calendar months of completed handovers, order values and new customer accounts. No payment, cash receipt or profit calculations.
- [x] Activity shortcuts to enquiries, sourcing, inspections, orders, reservations, collections and deliveries. Expiring reservations cover the next 72 hours. Refresh on entry or with Refresh overview.
- [x] Thirty-day rankings for published inventory and recognised brands from sourcing requests. Count a signed-in listing view once per account, listing and Lagos calendar day from deployment. Exclude sample cars. No historical view estimates. The analytics API omits customer identities and raw requests.

### Milestone 06 · Administration and support

- [x] The sole owner can review successful MFA sign-ins, explicit sign-outs and changes to inventory, purchase eligibility, enquiries, inspections, sourcing, orders, reservations, fulfilment, settings and support. The activity log starts at deployment and records actions and references in the same transaction as the change. No API edits or deletes log entries. Customer messages, contact values and credentials are excluded.
- [x] Business settings publish the support email, Nigerian phone and WhatsApp numbers, address and opening hours on the storefront and customer support page. The public email defaults to the existing support inbox. Owner credentials and authentication email delivery are independent.
- [x] Customers can open private support threads, reply, resolve and reopen. The owner inbox filters by status. The overview counts requests awaiting a dealership reply. Dashboard notifications show the latest status for up to 30 recent threads. No outbound messaging service or payment workflow added.

### Owner access and customer dashboard navigation

- [x] Restore MFA-authenticated owner sessions across refreshes and tabs with a browser-session cookie. Preserve the current owner section. Explicit sign-out revokes the session, and the server enforces a 12-hour inactivity limit.
- [x] Group customer navigation by vehicles, dealership and purchases. Show current order and reservation details, inspection and support shortcuts, and labelled samples. Notifications open the related section. Browser history and section URLs work together. A service failure no longer hides unrelated updates.

### Owner publication
- [x] Publish all six views from Vehicle inventory. Leave Keep hidden selected for drafts. The homepage prioritises available dealership vehicles, featured first, with samples filling spare spaces during testing. Signed-in customers see all six views. Catalogue pages refresh on focus and check every minute.

### Live customer and owner workflows
- [x] Retire the owner demo portal, demo sessions and simulated customer workflows. Keep labelled reference vehicles available for enquiries and sourcing. Only dealership stock can be ordered, reserved or booked for inspection.
- [x] Private enquiry replies on both dashboards, stale reply protection, owner resolution and customer notification updates. Replies are removed with the enquiry.
- [x] Group owner navigation by task. Separate viewing the latest five completed orders from manual verification of offline purchases and undo.

### Sample inventory handover
- [x] Vehicle inventory displays reference and uploaded cars in one grid. Remove examples individually or all twelve together and use Removed to restore them. Visibility is saved in Turso. The control affects only built-in examples and works with zero or one published vehicle. No code changes or redeployment required in accounts mode.

### Handover and policies
- [x] Display six selectable views and specifications in the main inventory. Use Business settings to manage the public contact email and authorise a client handover. See [handover instructions](backend/OPERATIONS.md).
- [x] Publish privacy and service information at /privacy and /terms with the configured contact email.
- [ ] Review notices with the dealership, confirm retention and service arrangements, and check real inventory before launch. Perform the transfer only at final handover.

### Guided listing and dealership setup
- [x] Add and edit vehicles through Basics, Features, History, Photos and Review. Save private drafts and require six photos before publishing.
- [x] Keep optional phone, WhatsApp, hours, address and delivery information hidden until entered in Business settings. Publish collection and delivery instructions in the footer and service terms.
- [ ] Client to enter approved business information and replace reference listings. Keep current Vercel addresses until domain approval.

### Storefront and featured photography
- [x] Lead both homepages with the same available inventory and photographed examples in matching order. IDs 10–12 each have one credited reference photo. IDs 1–9 retain six illustrated views. Owner uploads still need six views to publish.
- [x] Extend removal, restoration, saved vehicles and recent views to twelve examples. Keep existing hidden IDs during the database upgrade.

### Order conversations and contact
- [x] All signed-in buyers can request 1–30 day holds on published, available vehicles. Approval starts the hold. Past-purchase verification remains available for records only.
- [x] Orders require a purchase note, phone, handover method and versioned terms and privacy acceptance. Only the buyer and dealership can exchange messages on a pending or approved order. Conversations become read-only on closure.
- [x] Use the saved business WhatsApp number for direct vehicle questions and order follow-up. Only offer the dealership an outgoing WhatsApp link if the buyer opted in. External messages and calls remain outside the website.
- [ ] Client to confirm the policies, official business number, response owner and handover procedure. Check a real WhatsApp handoff before accepting live requests. Opt-in group links remain deferred.
- [x] Limit home to three highlights and move browsing to the catalogue. Editing a built-in car creates a replacement draft. Publishing six owner photos retires the original in the same database transaction.

### Dashboard unread messages
- [x] Owner and buyer dashboards show incoming order, enquiry and support messages by section and conversation. Visible dashboards check every 15 seconds and on focus. A visible incoming message clears its own unread status across sessions. Older messages start as read. Alerts stay inside the dashboards.
