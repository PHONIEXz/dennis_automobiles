# Dennis Automobiles backend

This independent Node package keeps database credentials and dependencies out of the Vite project. The public demo and local owner preview still use samples. The inventory API is ready for local testing. The website is still independent of these endpoints.

## Local setup

Use Node 24 LTS. From backend, copy .env.example to .env and run these commands in order.

```sh
npm ci
npm run generate
npm run migrate
npm run seed
npm test
npm start
```

The CLI uses DATABASE_URL=file:./dev.db relative to prisma/schema.prisma. The preparation script opens that file without truncation. The runtime uses the same path. Keep the file and credentials outside version control. The server listens on loopback port 4000. GET /health checks the process. GET /ready returns 503 until Vehicle is readable.

## Local inventory API

Use a dedicated local file. The optional seed imports nine fictional listings with stable IDs and six media references each. It leaves existing IDs unchanged. Run from the full repository so the sample modules in src/data are present.

For protected routes, generate two separate random values with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` twice. Set LOCAL_CUSTOMER_TOKEN and LOCAL_OWNER_TOKEN in backend/.env before starting. Keep both server-side. Send one as an Authorization bearer token in a local HTTP client. No tokens means no access to protected routes. Server-side demo grants expire one hour after startup and are disabled for production and hosted databases. Rotate the values before restarting to revoke previous credentials. These grants are temporary until account sessions and owner MFA are implemented.

| Endpoint | Access and response |
| --- | --- |
| GET /api/v1/public/vehicles | At most six available listings with ID, make, model, year, priceNaira and one media reference. Ignores query parameters. |
| GET /api/v1/vehicles | Customer or owner. Returns items, total, page, limit and pages. Customers see available, reserved and sold vehicles only. |
| GET /api/v1/vehicles/:id | Same access. Includes ordered media. Hidden or missing listings return 404 for customers. |
| PATCH /api/v1/vehicles/:id/availability | Owner only. Send JSON such as `{"expectedStatus":"AVAILABLE","status":"RESERVED"}`. A stale or disallowed change returns 409. |

Example search — `/api/v1/vehicles?q=Toyota&state=LAGOS&condition=LOCALLY_USED&maxPrice=12000000&sort=priceAsc&page=1&limit=12`

Search words can match different fields. Exact filters include make, model, bodyType, town, transmission, fuel, state, condition and status. Use uppercase schema enums such as OYO, FOREIGN_USED and AVAILABLE. Inclusive ranges use from and to for model years, minPrice and maxPrice for whole naira, and maxMileage for kilometres. Prices are returned as decimal strings. Sort by newest, priceAsc, priceDesc, yearAsc, yearDesc or mileageAsc. Ties use ascending ID. Pages start at 1 with 12 rows by default and a maximum of 50. Invalid filters return 400, missing or expired credentials 401 and insufficient privileges 403.

Drafts can be published or archived. Available vehicles can be reserved, sold or archived. Reservations can be released or marked sold. Sold vehicles can be archived. Restoring an archive returns it to draft. This changes listing visibility only. Reservation approvals, expiry and sale records remain separate future work.

## Boundaries

- src/server.js owns startup, environment validation and shutdown. src/app.js takes an injected Prisma client, limits JSON bodies and returns generic errors. src/database.js configures Prisma through the libSQL adapter.
- Add versioned routers behind server-side identity checks. Keep public teaser projections separate. Validate inputs with Zod, authorise each record and keep transactions in service functions. Return whole-naira BigInt fields as decimal strings at the HTTP boundary.
- Vehicle IDs are stable strings. Listings start as drafts. Price and budget checks in the SQL migration require positive integers. Preserve these custom constraints in future SQLite table rebuilds. Store media object keys separately from the vehicle.
- Enquiries can stand alone. Request retry keys are unique per buyer. A linked inspection must reference the same buyer and vehicle as the proposal. Keep times in UTC and display them in Africa/Lagos. Customer is a contact record only. Authentication, reservation eligibility, orders and payment records belong to subsequent milestones.

## Compatibility and hosted verification

The default test applies the initial SQL to a fresh temporary libSQL database, checks readiness, relations, duplicate rejection, persistence and rollback, then removes only its own temporary files. Prisma 6.19.2 and its matching adapter passed locally on Node 24. The test does not use runtime credentials.

### Hosted sandbox

In GitHub Actions, select [Turso sandbox compatibility](https://github.com/PHONIEXz/dennis_automobiles/actions/workflows/turso.yml), choose **Run workflow**, select **main** and run. The manual workflow targets dennis-automobiles-test only. It installs the locked backend dependencies and generates Prisma Client before supplying the repository secret TEST_TURSO_TOKEN to the test step. Missing credentials fail the job. The job can initialise an empty database and temporarily write sample records. Inspect the hosted test result before reporting compatibility. No Vercel credentials are required.

#### Running outside GitHub

Use a disposable Turso database whose hostname starts with dennis-automobiles-test-. Supply TEST_TURSO_URL and TEST_TURSO_TOKEN through the test environment. The URL may also be stored in the ignored backend/.env.test file. Keep the token in a secret manager. For Cloud HTTP secrets, allow only the exact database hostname and use Node 24 with --use-env-proxy. The test uses HTTPS and requires a read/write token.

After npm ci and npm run generate, set RUN_TURSO_TEST=yes to opt in. Set INIT_TURSO_TEST=yes only to initialise a new sandbox. From backend run `node --use-env-proxy --env-file-if-exists=.env.test --test test/hosted.test.js`. The first test always runs locally. Check that the second test passed and was not skipped.

The initialiser applies the first SQL migration only when no user tables exist. An incomplete schema stops the check. The probe commits a unique draft, reads it from a second client, triggers a duplicate ID inside a transaction, verifies rollback and removes the draft. Use only disposable data. Interrupted runs may leave sample records.

For a future runtime, supply TURSO_DATABASE_URL and TURSO_AUTH_TOKEN together through server-side secrets. Never use VITE_ variables. Keep DATABASE_URL local for Prisma CLI. npm run migrate only updates the local file. Review and apply SQL separately for hosted Turso. Verify remote behaviour, contention under concurrent holds, recovery and costs before selecting a provider.
