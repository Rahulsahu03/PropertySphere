# Assessment 07 – Rental Lifecycle Engine
- **Objective**: Enforce Listing -> Inquiry -> Visit -> Application -> Approval -> Contract -> Activation -> Rent Schedule -> Payment -> Renewal/Termination with transactions and idempotency.
- **Implementation**: `apps/api/src/modules/lifecycle/lifecycle.router.ts`, `leases/leases.router.ts`, `payments/payments.router.ts`, `maintenance/maintenance.router.ts`.
- **Tests**: `apps/api/src/__tests__/api.test.ts` (duplicate application, incomplete contract, overlapping lease, payment idempotency, maintenance transition).
- **Limitations**: None.
