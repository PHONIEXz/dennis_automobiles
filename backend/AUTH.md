# Account API

Run the [backend setup](README.md#local-setup) including migration 0002. Use fictional accounts in development. The browser demos remain separate. The hosted sandbox probe checks the foundation and authentication migrations using disposable identities.

## Customer access

Configure SMTP_HOST, SMTP_FROM, SMTP_USER and SMTP_PASSWORD on the backend for implicit TLS on port 465. For local file databases only, set NODE_ENV=development and LOCAL_AUTH_OUTBOX=1 instead. Read the JSON messages under ~/.dennis-auth on a private machine and delete them after testing. Never expose that directory, the database or environment files through a web server. Without a delivery method, email requests return 503.

Send JSON under `/api/v1/auth`. Email addresses are trimmed and lowercased.

| POST path | Fields | Result |
|---|---|---|
| /email | email, purpose (register or reset) | 202 regardless of eligibility. Delivery is asynchronous. |
| /register | code, name, password | 204 after email verification. Use 15–128 characters for passwords. |
| /reset | code, password | 204 and all customer sessions revoked. |
| /login | email, password | Bearer token and expiry, valid for eight hours. |
| /owner/login | email, password, otp (six digits as a string) | Owner dashboard session cookie. Non-browser bearer tokens expire after 15 minutes. |
| /logout | Current bearer token in header | 204 and current session revoked. |
| /logout-all | Current bearer token in header | 204 and all sessions for this identity revoked. |

Use `Authorization: Bearer <token>` on protected routes including GET /api/v1/auth/session. Keep tokens in memory and require HTTPS outside loopback. Codes expire after 15 minutes. Successful registration or reset consumes all outstanding codes for the email. Seed accounts without password hashes cannot use reset. Passwords use Argon2id. The database stores SHA-256 digests of random session and email tokens.

## Sole owner

The owner dashboard sends the custom `X-Owner-UI` header on same-origin requests. After MFA, the dedicated owner host sets a Secure, HttpOnly, SameSite=Strict session cookie without a persistent expiry. GET /api/v1/auth/owner/session validates the session against the current owner credentials. Opening or returning to the dashboard and periodic user interactions renew the 12-hour inactivity limit. Passive expiry checks do not renew it. Sign out to revoke access across tabs, especially on shared devices or when a browser restores the last session.

There is no public owner registration or email reset. Without owner configuration, owner access is disabled. On a trusted private Bash terminal in backend, use a unique password from a password manager. Disable terminal recording and shell tracing.

```bash
read -rs -p 'Owner password: ' pass
printf '\n'
printf '%s' "$pass" | node src/setup-owner.js
unset pass
```

Save the two printed values and OWNER_EMAIL as backend secrets. Preserve the literal dollar signs in the hash. Enrol the Base32 secret manually in an authenticator using SHA-1, six digits and a 30-second interval. Keep server time synchronised. Each time step can succeed once, including across restarts. Keep the password separate from the authenticator.

For lost access, verify the owner's identity offline through the trusted deployment administrator. Generate fresh credentials, replace both secrets, restart all instances and enrol the new factor. Confirm the old token fails and the new login succeeds. Never restore old credentials. For ordinary revocation use logout-all.

## Before hosting

The single-process IP limits per 15 minutes are five email requests, ten registration/reset submissions and ten combined login attempts. Configure trusted proxy handling and shared account and IP limits before scaling. Verify SMTP delivery, protect audit records, add mail monitoring and test the migration on a separate sandbox with a backup. Verify HTTPS, owner page protection and real browser sign-out before connecting either frontend.
