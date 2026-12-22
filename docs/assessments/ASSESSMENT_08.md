# Assessment 08 – Property Integrations
- **Objective**: Integrate sandbox adapters for maps, private object storage, e-signature, payments, and email/in-app notifications with timeouts, retries, and HMAC webhook verification.
- **Implementation**: `apps/api/src/integrations/*`, `apps/api/src/modules/webhooks/webhooks.router.ts`, `apps/worker/src/worker.ts`.
- **Tests**: `apps/api/src/__tests__/api.test.ts` (`verifies webhook HMAC signatures and rejects forged payloads`).
- **Limitations**: All external providers run in local educational sandbox mode; no real charges or legally binding signatures are created.
