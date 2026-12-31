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

The next dependency is authenticated customer sessions and owner MFA. Keep the local grants and existing sample paths isolated from live storage.
