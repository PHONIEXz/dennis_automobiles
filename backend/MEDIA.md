# Vehicle photography storage

## Milestone 04 decision

Use Cloudflare R2 Standard for the hosted pilot. Keep the bucket private. Store only the stable object key, caption and display position in Prisma's existing VehicleMedia records. Keep sample assets and credited Featured Vehicles references in the frontend. No hosted resources or billing changes are part of this decision.

### Cost and trade-offs

A planning example assumes 500 vehicles, six processed photos each and 500 KB per photo. That uses 1.5 GB. With one write per photo and 100,000 uncached reads per month, this fits the [R2 Standard monthly free allowance](https://developers.cloudflare.com/r2/pricing/) of 10 GB-months, one million Class A operations and ten million Class B operations, assuming no other usage. R2 has no direct internet egress charge. Image processing, backups, application hosting and retained versions can add costs.

[Vercel Blob](https://vercel.com/docs/vercel-blob/usage-and-pricing) integrates with the existing deployment platform. Its transfer and origin charges can grow with gallery traffic. R2 keeps delivery costs predictable and works with an S3 client in the independent Express service. The trade-off is a separate provider account and credentials. Measure load times on Nigerian mobile networks and confirm the operating budget before production.

## Integration plan

1. Use separate sandbox and production buckets with bucket-scoped server credentials. Keep public access disabled. Generate immutable keys such as `vehicles/<vehicleId>/<uuid>.webp` server-side. Treat keys as identifiers only.
2. Require an authenticated owner session with MFA for uploads. Enforce the six-photo limit, byte and pixel limits, decode and re-encode supported raster images, strip location metadata and check for sensitive documents or plates before publication.
3. Upload a new object before saving its key. Update the ordered media records transactionally. On failure, clean up unreferenced uploads. After replacement or listing deletion, reconcile unused keys against the database after a grace period. A database cascade cannot remove stored objects.
4. Authorise each read against the current inventory query. Guests get only the first photo of the six public previews. Customers get galleries for available, reserved and sold listings. Draft and hidden media require owner access. Issue [presigned GET URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/) on the R2 S3 endpoint with a five-minute expiry. Prevent caching of signed responses and redact URLs from logs. A copied link remains usable until expiry.
5. Before rollout, test upload and retrieval after restart, cross-role access, expired links, hiding a listing, concurrent replacement, failed database writes and orphan cleanup. Restore a backup into an isolated bucket and verify image checksums and caption order against a database snapshot.

The account service handles customer sessions and owner MFA. Keep test grants isolated from live storage.

## Activate owner inventory

The customer site and the owner site each have a demo build and a live build. Live mode starts with zero listings and never falls back to samples. Keep the sample seed away from the live database. Legacy seed rows have no collections metadata and are excluded from the managed catalogue. Archiving preserves history and stored photos. It does not permanently erase files.

1. Configure a private Cloudflare R2 Standard bucket with public development URLs and public custom domains disabled. Use a dedicated key with object read and write access scoped to this bucket. Put R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY in backend secrets only. Run `node --env-file-if-exists=.env src/check-r2.js` from backend. It writes a unique temporary image, checks signed and unsigned access on the S3 endpoint and removes that image. Check public domain settings separately.
2. Follow [account setup](AUTH.md) for owner MFA and customer mail. Use a fresh database without sample data. From backend run `npm ci`, `npm run generate`, `npm run migrate` for local SQLite and `npm start`. For Turso back up the target first and apply migration 0003_catalogue after 0001 and 0002. The manual workflow targets the disposable sandbox only.
3. Set VITE_INVENTORY=live in the shell for both frontend builds. Run `npm run build` and `npm run build:owner` from the repository root. Keep dist and owner-live-dist on separate HTTPS origins. Route /api/v1 on each origin to the Express server before SPA rewrites. Preserve cookies and authorization headers, allow up to 13 MB JSON for authenticated owner writes, disable caching for API responses and redact signed URLs. Keep owner hosting private pending access review. The development commands `npm run dev` and `npm run dev:owner` proxy to port 4000. Use localhost for secure cookies.
4. Sign in to the owner site with your password and authenticator code. Choose **Add vehicle**, enter the vehicle details and upload front, side, rear, interior, dashboard and engine images. Use JPG, PNG or WebP up to 12 MB each. Check for private information before upload. Save a partial set with **Keep hidden** selected. With all six photos, choose **Preview**, then **Back to editor**. Select **Featured** for the homepage, clear **Keep hidden** and save. Only available vehicles qualify for the guest page. The first three featured cars appear there, or the latest available cars when none are featured.
5. Use **Edit vehicle** to replace individual views, change price or availability, or hide a listing. **Remove** archives it after confirmation. Owner thumbnails use short-lived links. Refresh the inventory to renew them before editing. The customer catalogue checks for changes on navigation, focus and every minute on active inventory pages. Cached signed links expire within five minutes.

The owner browser keeps its bearer token in memory for the session. Customer browser login uses a secure HttpOnly cookie. The API validates the owner session before parsing photo payloads, decodes and re-encodes each new image and commits the listing and ordered media references together. Replaced objects are deleted after commit. Interrupted uploads and uncertain commits can leave unreferenced objects. Reconcile them with VehicleMedia and backups before deletion. Customer orders, reservations, enquiries and inspections in the browser still use the existing preview flows.

### Owner service startup

Use VITE_INVENTORY=live in the build process environment. Only deploy owner-live-dist behind the private owner gateway. The owner-dist folder is for demos. With NODE_ENV=production or VERIFY_OWNER_SERVICE=1, the API checks owner configuration, queries the migrated tables, rejects legacy inventory and probes the bucket before listening. Each startup writes and deletes one unique check image. This S3 endpoint test cannot detect public custom domains or r2.dev access. Verify both independently in Cloudflare before activation.

### Private owner process

Use R2_BUCKET=dennis-automobiles-vehicles with a dedicated bucket-scoped object read/write key. The ChatGPT connector authorises administrative checks independently of the application's S3 credentials. Do not place secrets in Git, chat or frontend environment variables.

After a live owner build, run a separate backend process with OWNER_SITE=1 and the backend secrets. This mode checks the database, R2 and owner configuration before opening its loopback listener. It serves owner-live-dist, owner login, logout and owner inventory only. Keep it behind a private HTTPS access gateway for remote use. Do not route the public customer origin to this process. The customer API process must use the same managed database and bucket.

### Dedicated Vercel project

Use dennis-automobiles-owner with Node 24, root owner, repository files outside the root enabled and output dist. Install with `cd .. && npm ci && cd backend && npm ci && npm run generate`. Build with `cd .. && npm run build:owner`. Keep Vercel Authentication active and do not attach unprotected custom domains. The owner function requires dedicated migrated TURSO_DATABASE_URL and TURSO_AUTH_TOKEN, OWNER_EMAIL, OWNER_PASSWORD_HASH, OWNER_TOTP_SECRET and all four R2 settings. Only VITE_INVENTORY=live is a frontend setting. Cold starts run the storage check. Protect against distributed login attempts at the gateway before launch. Verify deployed API routing, native dependencies, login, six-photo save and sign-out before sharing the URL.

The dedicated Vercel production build checks the exact owner Turso hostname when TURSO_AUTH_TOKEN is configured. An empty database receives migrations 0001–0003 in one transaction without samples. A different existing schema stops the build for manual review. Leave Vercel Authentication enabled for all deployments, including the production alias. Redeploy after changing secrets.
