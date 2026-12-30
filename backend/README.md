# Dennis Automobiles backend

This independent Node package keeps database credentials and dependencies out of the Vite project. The public demo and local owner preview still use samples. No buyer or owner data routes are mounted.

## Local setup

Use Node 24 LTS. From backend, copy .env.example to .env and run these commands in order.

```sh
npm ci
npm run generate
npm run migrate
npm test
npm start
```

The CLI uses DATABASE_URL=file:./dev.db relative to prisma/schema.prisma. The preparation script opens that file without truncation. The runtime uses the same path. Keep the file and credentials outside version control. The server listens on loopback port 4000. GET /health checks the process. GET /ready returns 503 until Vehicle is readable.

## Boundaries

- src/server.js owns startup, environment validation and shutdown. src/app.js takes an injected Prisma client, limits JSON bodies and returns generic errors. src/database.js configures Prisma through the libSQL adapter.
- Add versioned routers behind server-side identity checks. Keep public teaser projections separate. Validate inputs with Zod, authorise each record and keep transactions in service functions. Return whole-naira BigInt fields as decimal strings at the HTTP boundary.
- Vehicle IDs are stable strings. Listings start as drafts. Price and budget checks in the SQL migration require positive integers. Preserve these custom constraints in future SQLite table rebuilds. Store media object keys separately from the vehicle.
- Enquiries can stand alone. Request retry keys are unique per buyer. A linked inspection must reference the same buyer and vehicle as the proposal. Keep times in UTC and display them in Africa/Lagos. Customer is a contact record only. Authentication, reservation eligibility, orders and payment records belong to subsequent milestones.

## Compatibility and hosted verification

The default test applies the initial SQL to a fresh temporary libSQL database, checks readiness, relations, duplicate rejection, persistence and rollback, then removes only its own temporary files. Prisma 6.19.2 and its matching adapter passed locally on Node 24. The test does not use runtime credentials.

For hosted verification, use a dedicated disposable Turso database. Apply prisma/migrations/0001_foundation/migration.sql once to the empty sandbox via the Turso SQL shell. Supply TEST_TURSO_URL (libsql://database-organisation.turso.io), TEST_TURSO_TOKEN and RUN_TURSO_TEST=yes in the test process environment. Run npm test. The hosted probe writes a draft inside a transaction and checks that rollback removed it. Never target production. The hosted check is skipped by default.

For a future runtime, supply TURSO_DATABASE_URL and TURSO_AUTH_TOKEN together through server-side secrets. Never use VITE_ variables. Keep DATABASE_URL local for Prisma CLI. npm run migrate only updates the local file. Review and apply SQL separately for hosted Turso. Verify remote behaviour, contention under concurrent holds, recovery and costs before selecting a provider.
