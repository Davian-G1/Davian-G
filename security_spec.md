# Security Specification — DAVIAN G 2.0

## Data Invariants
1. Public readers may ONLY read documents explicitly marked `status == 'published'` (or `enabled == true` for social links) and the public configuration documents `settings/site` and `settings/artist`.
2. Private collections (`admins`, `mediaAssets`, `auditLogs`) are strictly restricted to verified administrators.
3. No unverified email (`email_verified != true`) may ever pass admin authorization checks.
4. Immutable timestamps (`createdAt == request.time` on create; `incoming().createdAt == existing().createdAt` and `incoming().updatedAt == request.time` on update).
5. Private purchasable ZIP files live exclusively in server-side `./storage/private/` and are delivered only via short-lived HMAC-signed download tokens after server-side order verification.
6. Payment status is NEVER accepted from browser query parameters or client request bodies; checkout orders are verified on the server (via signed Stripe webhooks when configured, or explicit server-side test mode confirmation).

## Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `/releasedMusic/adicta`
2. Unauthenticated read of `/mediaAssets` or `/auditLogs`
3. Unverified email matching admin (`email_verified: false`) attempting write to `/upcomingReleases/reflections`
4. Non-admin authenticated user reading `/upcomingReleases` with `status == 'draft'`
5. Shadow field injection (`isVerified: true` or `role: 'super_admin'`) on `/releasedMusic` create
6. Self-promotion by non-admin creating `/admins/{ownUid}`
7. Poisoned document ID (`../../etc/passwd` or 300-char string) on `/products/{productId}`
8. Forged client timestamp (`createdAt: '2020-01-01'`) on `/auditLogs`
9. Mutating or deleting an existing `/auditLogs/{logId}` document
10. Oversized string payload (> 10KB title) on `/products` update
11. Invalid category enum (`category: 'Executable'`) on `/products` create
12. Negative price (`priceUsd: -50`) on `/products` create
