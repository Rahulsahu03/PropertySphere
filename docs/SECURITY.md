# Security Architecture

- **Password Hashing**: `bcryptjs` (cost factor 10) for all user passwords.
- **JWT & Refresh Token Rotation**: Short-lived JWT access tokens (`15m`) paired with opaque SHA-256-hashed refresh tokens (`7d`) stored in `refresh_tokens` with `familyId` reuse detection. Reusing a rotated/revoked token revokes the entire token family.
- **HTTP-Only Cookies & CSRF**: Auth endpoints set `httpOnly`, `sameSite: 'lax'` cookies alongside a `ps_csrf_token` double-submit cookie validated by `csrfProtection` for cookie-authenticated state-changing requests.
- **RBAC & Resource-Level Authorization**: Every sensitive endpoint enforces both role permissions (`requirePermission`) and resource ownership/assignment (`assertPropertyOwnerOrAdmin`, `assertPropertyStakeholder`, `assertLeaseAccess`, `assertDocumentAccess`).
- **Private Documents**: Documents are stored outside public web roots and accessed only via short-lived HMAC-SHA256 signed URLs (`/api/v1/documents/:id/signed-url` -> `/download?expires=...&sig=...`).
- **Rate Limiting & Headers**: `helmet()` security headers, `express-rate-limit` on `/api/v1` and stricter limits on `/auth/*`, and redacted structured JSON logging (`apps/api/src/lib/logger.ts`).
