# Dennis Automobiles — Website Prototype

A React + Vite + Tailwind CSS frontend prototype for Dennis Automobiles.

## What's implemented

- Responsive dealership homepage.
- Vehicle inventory cards with sample vehicle content.
- Search by vehicle name, location, type, or condition.
- Filters for vehicle condition and body type.
- Sorting by featured, newest, and price.
- Favourite toggles (temporary in-memory state).
- Vehicle detail modal.
- Enquiry form that prepares an email using the visitor's email application.
- Responsive mobile navigation.
- About, customer journey, and enquiry call-to-action sections.

## Important prototype limitations

The public site is a sample frontend. See the [separate backend setup](backend/README.md) for Milestone 04.

- Vehicle records, prices, specifications, and images are sample/demo content. Replace them with client-approved inventory.
- Set `VITE_DEALERSHIP_EMAIL` to enable the email draft and `VITE_DEALERSHIP_WHATSAPP` to enable WhatsApp (Nigerian number in +234 format). Use confirmed dealership contact details and rebuild after changing these public Vite settings.
- The enquiry form uses `mailto:`. It does not save enquiries to a server or send them automatically.
- Favourites use browser storage per demo account.
- Login, owner workflows, reservations and delivery estimates are simulations. Production authentication and payments are pending.
- Do not publish the demo vehicle prices as real dealership offers.

## Requirements

- Node.js 20.19+ or 22.12+ recommended for current Vite 7.
- npm.
- ARM64 Node.js is recommended for the Snapdragon-based Windows laptop.

## Run locally

From the project folder:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

Create a production build:

```powershell
npm run build
```

Preview the production build:

```powershell
npm run preview
```

## Design direction and milestones

The client reviewed the initial draft and requested more colour. Use the logo as the palette reference. See the [project roadmap](ROADMAP.md) for progress, decisions and launch checks.
