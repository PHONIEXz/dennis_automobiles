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

This is a frontend milestone, not a production dealership platform.

- Vehicle records, prices, specifications, and images are sample/demo content. Replace them with client-approved inventory.
- `contact@dennisautomobiles.com` is a placeholder in the enquiry form. Replace it with the client's confirmed address.
- The enquiry form uses `mailto:`. It does not save enquiries to a server or send them automatically.
- Favourites are not persisted after refresh.
- There is no authentication, database, admin dashboard, reservation backend, payment integration, or delivery calculation yet.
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

## Suggested next milestone

1. Confirm brand assets and real contact details with the client.
2. Replace sample inventory with approved vehicle data and images.
3. Add a backend API and database schema.
4. Implement secure customer accounts and dealership admin authentication.
5. Implement dealership-reviewed reservation requests.
6. Add validation, tests, privacy/terms content, and deployment configuration.

## Design direction

Current approved direction: premium minimalism with `#FAFAFA` white, `#F2F2F2` light grey, `#222222` charcoal, and `#777777` muted grey. No gold accent.
