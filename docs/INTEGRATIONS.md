# Integrations & Sandbox Adapters

PropertySphere uses provider adapters so local/educational environments run without paid third-party credentials while maintaining realistic contracts, timeouts, retries, HMAC webhook verification, and idempotency.

| Integration | Sandbox Adapter | Live / Production Equivalent | Safety Guard |
| :--- | :--- | :--- | :--- |
| **Maps & Geo** | FastAPI Haversine + coordinate presets | Mapbox / Google Maps + PostGIS | Clearly labeled spherical approximation |
| **Object Storage** | Local disk (`./uploads`) + HMAC signed URLs | AWS S3 / Cloudflare R2 presigned URLs | MIME & 10MB size validation; short-lived TTL |
| **E-Signature** | `SANDBOX_ESIGN` envelope & signature timestamps | DocuSign / Dropbox Sign | `isLegallyBinding: false` explicitly returned |
| **Payments** | `SANDBOX_PAYMENT` + `idempotencyKey` | Stripe PaymentIntents + Webhooks | Never charges real cards; deterministic `fail-` test key |
| **Notifications** | In-app DB records + structured `EMAIL_SANDBOX` logs | Resend / SendGrid / SES | No external emails sent in sandbox mode |
