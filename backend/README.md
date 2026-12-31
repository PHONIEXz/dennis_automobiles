# Dennis Automobiles backend

Live catalogue and owner setup is documented in [Activate owner inventory](MEDIA.md#activate-owner-inventory). Skip the sample seed for managed inventory.

This independent Node package keeps database credentials and dependencies out of the Vite project. The public demo and local owner preview still use samples. The inventory and enquiry APIs are ready for local testing. The default demo build remains independent of these endpoints.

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

Use a bearer session from the [account API](AUTH.md). The running server ignores old LOCAL_CUSTOMER_TOKEN and LOCAL_OWNER_TOKEN values.

| Endpoint | Access and response |
| --- | --- |
| GET /api/v1/public/vehicles | At most six available listings with ID, make, model, year, priceNaira and one media reference. Ignores query parameters. |
| GET /api/v1/vehicles | Customer or owner. Returns items, total, page, limit and pages. Customers see available, reserved and sold vehicles only. |
| GET /api/v1/vehicles/:id | Same access. Includes ordered media. Hidden or missing listings return 404 for customers. |
| PATCH /api/v1/vehicles/:id/availability | Owner only. Send JSON such as `{"expectedStatus":"AVAILABLE","status":"RESERVED"}`. A stale or disallowed change returns 409. |

Example search — `/api/v1/vehicles?q=Toyota&state=LAGOS&condition=LOCALLY_USED&maxPrice=12000000&sort=priceAsc&page=1&limit=12`

Search words can match different fields. Exact filters include make, model, bodyType, town, transmission, fuel, state, condition and status. Use uppercase schema enums such as OYO, FOREIGN_USED and AVAILABLE. Inclusive ranges use from and to for model years, minPrice and maxPrice for whole naira, and maxMileage for kilometres. Prices are returned as decimal strings. Sort by newest, priceAsc, priceDesc, yearAsc, yearDesc or mileageAsc. Ties use ascending ID. Pages start at 1 with 12 rows by default and a maximum of 50. Invalid filters return 400, missing or expired credentials 401 and insufficient privileges 403.

Drafts can be published or archived. Available vehicles can be reserved, sold or archived. Reservations can be released or marked sold. Sold vehicles can be archived. Restoring an archive returns it to draft. This changes listing visibility only. Reservation approvals, expiry and sale records remain separate future work.

## Local customer enquiries

Run `npm run seed` again if you set up the inventory API earlier. This adds the fictional local-buyer account without overwriting existing inventory. Use the account sessions described above and sample contact details only.

| Endpoint | Behaviour |
| --- | --- |
| POST /api/v1/enquiries | Customer only. Submit a general question or include a published vehicle ID. Returns 201 with a Location header, reference ID, vehicle ID and timestamps. |
| GET /api/v1/enquiries | Customers see only their own history. The owner sees the inbox including contact details. Optional status=open or status=resolved and page starting at 1. Returns up to 20 newest items and hasMore. |
| GET /api/v1/enquiries/:id | Same visibility rules. Another customer's record returns 404. |
| PATCH /api/v1/enquiries/:id | Owner only. Send `{"status":"resolved"}` or `{"status":"open"}`. Repeating a resolution preserves its timestamp. |

Example JSON submission

```json
{
  "name": "Ada",
  "email": "ada@example.com",
  "phone": "0801 234 5678",
  "vehicleId": "7",
  "message": "Can I inspect this Corolla in Ikeja?"
}
```

Name, email and message are required. Phone is optional and normalised to +234. Omit vehicleId for a general question. Invalid fields return 400. Missing, draft and archived vehicles return 404. Send a fresh UUID in the optional Idempotency-Key header for each new submission and reuse it on retry. An identical retry returns 200 with the original ID. Changed content with that key returns 409. The server assigns the customer identity from the session.

The local API persists messages only. The deployed form still opens an email draft. Preview integration, rate limiting, real sessions and contact data retention rules remain pending.

## Local vehicle sourcing

Use the account sessions and seed described above. The base path is `/api/v1/vehicle-requests`. All endpoints require a bearer token. The browser demo continues to use tab storage until integration.

| Method and relative path | Purpose |
| --- | --- |
| POST / | Customers submit preferences with a fresh UUID in the Idempotency-Key header. Returns 201 and a Location header. Retrying unchanged preferences returns 200. Conflicting preferences return 409. |
| GET / | Customer history or owner inbox. Filter by status (RECEIVED, SOURCING, MATCHED or CLOSED) and page, starting at 1. Each page holds up to 20 summaries. |
| GET /:id | Read the request, contact preference, follow-up, event history and current available proposals. Another customer receives 404. |
| GET /:id/candidates | Owner only. Review up to 50 available candidates ordered by price. Check free-text preferences and timing manually. |
| PATCH /:id | Perform one action from the table below. Changes and history are saved in the same transaction. |

Example customer submission

```json
{
  "vehicle": "Toyota Corolla",
  "state": "LAGOS",
  "budgetNaira": "12000000",
  "contact": "0801 234 5678",
  "channel": "WhatsApp",
  "consent": true
}
```

Use WhatsApp or Phone call as the channel. Optional fields are town, condition (inventory enum), preferredYears (e.g. 2010–2015), preferences, timing and flexibility. Omit condition for any condition. Flexibility can allow other years, other states or similar models using the labels in the customer form. For similar models the owner checks model suitability.

| Action | Body and behaviour |
| --- | --- |
| source | Owner sends `{"action":"source","followUpAt":"2030-02-15T10:00:00+01:00"}` with a future timestamp. Starts or restarts the search. |
| propose | Owner sends `{"action":"propose","vehicleId":"7"}`. Rechecks criteria before sharing. The listing ID can be used for the later inspection handoff. |
| refine | Customer sends action refine and a preferences object containing a full new submission. Keeps the reference and resets the current search. |
| close | Either party sends `{"action":"close"}`. The record remains readable and further actions return 409. |

No messages, holds, inspections or payments are created by these routes.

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

After npm ci and npm run generate, set RUN_TURSO_TEST=yes to opt in. Set INIT_TURSO_TEST=yes to initialise an empty sandbox or upgrade a foundation sandbox without customer records. From backend run `node --use-env-proxy --env-file-if-exists=.env.test --test test/hosted.test.js`. The first test always runs locally. Check that the hosted test passed and was not skipped.

The initialiser applies the first SQL migration only when no user tables exist. The sandbox initialiser also adds the vehicle collections and featured fields from migration 0003. The authentication migration adds passwordHash and three tables transactionally. A partial authentication schema stops the check. The runner checks the schema twice, then tests registration, session persistence, inventory permissions, reset, owner MFA, replay and logout with temporary identities and simulated mail. The probe commits a unique draft, reads it from a second client, triggers a duplicate ID inside a transaction, verifies rollback and removes the draft. Use only disposable data. Interrupted runs may leave sample records.

For a future runtime, supply TURSO_DATABASE_URL and TURSO_AUTH_TOKEN together through server-side secrets. Never use VITE_ variables. Keep DATABASE_URL local for Prisma CLI. npm run migrate only updates the local file. Review and apply SQL separately for hosted Turso. Verify remote behaviour, contention under concurrent holds, recovery and costs before selecting a provider.

## Local inspection booking

Use the account sessions above with `/api/v1/inspections`. The customer demo still uses tab storage. No notifications, payments or vehicle holds occur.

Customers send POST with a fresh UUID in `Idempotency-Key` and a JSON body like this one.

```json
{"vehicleId":"1","date":"2099-05-01","time":"Morning","area":"Lekki","channel":"WhatsApp"}
```

- Add `requestId` for a current proposal from the customer's matched sourcing request. Only available vehicles qualify.
- Choose tomorrow or later in Nigeria. Morning and Afternoon use 09:00 and 14:00 WAT as window starts in `preferredAt`. Choose WhatsApp, Phone call or Email. Area accepts up to 70 characters.
- Creation returns 201 and a Location header. Same-key retries return the current record with 200. Changed payloads and duplicate active requests for the same customer, vehicle and window return 409. Five creations per customer per rolling hour are allowed, including later cancellations. Further creations return 429.
- GET the collection with optional `?page=1` for 20 records per page, latest preferred time first. GET `/:id` for details. Customers see their own records. Owners see all.
- PATCH `/:id` with `{"action":"confirm"}` as owner or `{"action":"cancel"}` as owner or booking customer before the window starts. Only one request per vehicle and window can be confirmed. Confirmation rechecks vehicle availability. Cancellation releases the window. Status values are REQUESTED, CONFIRMED and CANCELLED. Invalid transitions return 409.
