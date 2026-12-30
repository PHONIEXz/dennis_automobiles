# Dennis Automobiles — project development roadmap

**Current milestone: 04 · Backend and database design.** Localisation content and contact verification continue in parallel.

## Business and product

Dennis Automobiles manages its own inventory and customer transactions. Customers in Lagos, Oyo and Ogun will be able to discover vehicles, enquire, purchase and arrange garage collection or home delivery. Nationwide expansion is a longer-term goal. Public browsing will be open to everyone. Accounts will support personalised services, and eligible returning customers may request reservations.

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
| 04 · Backend and database | Design started | Design the REST API, test Prisma with Turso, configure persistent vehicle, customer and enquiry records, select image storage and implement server-side validation and error handling. |
| 05 · Customer accounts | Pending | Registration, login, password hashing and recovery, session management, profiles, saved vehicles and enquiry, purchase and reservation history. |
| 06 · Administration | Pending | Give authorised staff tools for listings, availability, pricing, customers, enquiries, reservations, sales, deliveries and analytics. Define business and technical roles, enforce access controls and record administrative activity. |
| 07 · Reservations and fulfilment | Pending | Verify prior dealership use and eligibility. Staff approve or reject requests. Enforce a maximum 30-day reservation, expire holds and update availability. Support garage collection, home delivery, order tracking and notifications. |
| 08 · Payments | Deferred | Once core operations are tested, select a provider and establish policies. Implement deposits, full payments, verification, transaction records, receipts and refunds. Test payment security and processing. |
| 09 · Security and quality | Pending | Review account, API, database and admin security. Validate inputs, apply rate limits, assess vulnerabilities, test backups and monitor errors. Check accessibility, performance, mobile and cross-browser behaviour and SEO. Prepare privacy and terms documents and review applicable Nigerian data protection requirements. |
| 10 · Production launch | Pending | Register and configure the domain. Deploy the production database and backend, upload verified inventory, configure administrators, train the owner and complete acceptance testing. Obtain client approval, launch, monitor and maintain the service. |

## Current delivery and immediate priorities

Version 2 is the continuing project. Version 1 supplied the redesign reference. The owner plans to retire it separately. [Version 2 deployment](https://dennisautomobiles.vercel.app/) · [Version 2 review branch](https://github.com/PHONIEXz/dennis_automobiles/pull/1) · [Version 1 reference](https://github.com/PHONIEXz/dennis-automobiles-vibrant)

The cloud Vite build passed and the branding preview was tested at 320, 390, 768 and 1440 pixels. The reported Vite issue concerns the local development machine. Verify dependency installation and the build there. [Branding preview](https://dennisautomobiles-7vtnnjhqv-phoenixr3born.vercel.app) · [Transparent logo](public/dennis-logo.webp) · [Favicon](public/dennis-icon.svg)

The localisation preview adds state and naira budget filters, search aliases for Tokunbo and Nigerian Used, clearer vehicle details and a buying and delivery guide. It uses sample inventory and smaller catalogue images. The enquiry interface accepts Nigerian phone formats and supports a vehicle-specific WhatsApp link once an official number is configured.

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

Confirm database architecture, backend hosting, image storage, payment provider and operating costs. Agree on returning-customer eligibility details, cancellation rules, delivery charges and service policies. Obtain verified inventory, register the domain and set the launch date.

Keep implementation simple, mobile-first, accessible and maintainable. Design for security, privacy and Nigerian market needs. Keep frontend and backend responsibilities clear, preserve milestones in version control and test before production deployment.

## Longer-term opportunities

Consider nationwide delivery, inventory analytics, automated customer communication, personalised recommendations, vehicle comparisons, financing partnerships and a dedicated mobile app as dealership demand grows.

## Internal page design preview

The public landing page remains the entry point for browsing. The customer area previews saved vehicles, enquiries and reservations. The administration area previews inventory search, enquiry queues, reservations and fulfilment. Both use sample records. Shortlists are stored in the current browser; account-backed history, server-side staff access and live management belong to Milestones 05–07.

## Milestone 04 · First backend delivery

The public landing page and internal page layouts have been reviewed. Use cool green, blue, silver and charcoal for the main interface. Keep cream out of page backgrounds, banners and dashboard cards. Carry forward verified dealership content and contacts as they become available.

1. Prove the proposed Prisma and Turso setup with a disposable database. Apply a migration, create and read a sample vehicle, and verify that a failed write leaves no partial records. Document the local and hosted connection settings before choosing the production database.
2. Store vehicle records with separate listing status, condition and state fields. Use whole naira amounts and a stable public listing ID. Store enquiry records separately with an optional vehicle reference and contact details supplied by the sender.
3. Deliver a public inventory API with search, condition, state, body type, maximum price, sorting and pagination. Expose published listings and their public fields. Retain the current filtering behaviour when the landing page switches to the API.
4. Add enquiry submission with server-side validation and clear feedback. Verify persistence and error handling on the preview deployment. Staff viewing and editing of private enquiries will require server-side access controls as part of the administrator milestone.
