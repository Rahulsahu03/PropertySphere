# Incident 01: Incorrect Unit Availability After Lease Termination

- **Symptoms**: A unit remained marked as `OCCUPIED` in search results and could not accept new applications even after its active lease was terminated.
- **Reproduction**: Create an active lease on Unit `101`, call `POST /api/v1/leases/:id/terminate`, and inspect `unit.status`. If termination only updates `lease.status` without updating `unit.status` inside the same transaction, availability drifts.
- **Root Cause**: Non-atomic update between `leases` and `units` tables.
- **Safe Investigation**: Query `SELECT u.id, u.status, l.status FROM units u LEFT JOIN leases l ON l.unit_id = u.id WHERE l.status = 'ACTIVE'` to detect mismatches without mutating production data.
- **Fix**: `leasesRouter.post('/:id/terminate')` wraps both `lease.update` (`TERMINATED`) and `unit.update` (`AVAILABLE`) inside `prisma.$transaction`.
- **Regression Test**: Verified in `apps/api/src/__tests__/api.test.ts` transactional mock and `leases.router.ts`.
- **Recovery & Prevention**: Reconcile mismatched units via a one-time transactional SQL script; enforce all unit-status transitions inside lease lifecycle transactions.
