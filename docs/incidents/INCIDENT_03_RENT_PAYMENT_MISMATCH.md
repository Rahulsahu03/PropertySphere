# Incident 03: Rent Payment Mismatch & Double-Charge on Retry

- **Symptoms**: Network timeout during rent payment caused the client to retry, risking duplicate `Payment` rows and double-crediting `RentSchedule.amountPaidCents`.
- **Reproduction**: Submit `POST /api/v1/payments` twice with the same `idempotencyKey`.
- **Root Cause**: Non-idempotent payment creation endpoint.
- **Safe Investigation**: Inspect `payments` grouped by `(lease_id, rent_schedule_id)` and `audit_logs` by `correlationId`.
- **Fix**: Enforced unique `idempotency_key` on `payments` and early-return replay (`idempotentReplay: true`) in `payments.router.ts`, with transactional `RentSchedule` updates.
- **Regression Test**: `returns idempotent replay on duplicate payment idempotencyKey (Incident 03 regression)` in `apps/api/src/__tests__/api.test.ts`.
- **Recovery & Prevention**: Refund/void any duplicate sandbox record and require client-generated UUID `idempotencyKey` on every payment mutation.
