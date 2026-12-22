# Incident 05: Failed Lease Activation Without Signatures

- **Symptoms**: A lease was prematurely activated before both tenant and owner completed contract signatures, or two concurrent activations attempted to activate overlapping leases on the same unit.
- **Reproduction**: Call `POST /api/v1/leases/:id/activate` while `signedByOwnerAt` is `null`, or issue two concurrent activations on the same `unitId`.
- **Root Cause**: Missing pre-activation contract completeness guard and database-level overlap exclusion.
- **Safe Investigation**: Query `leases` where `status = 'ACTIVE'` and `(signed_by_tenant_at IS NULL OR signed_by_owner_at IS NULL)`.
- **Fix**: `leases.router.ts` rejects incomplete contracts with `409 CONTRACT_INCOMPLETE`, and `0002_overlapping_leases_exclusion/migration.sql` enforces `leases_no_overlapping_active_unit` via PostgreSQL `EXCLUDE USING gist`.
- **Regression Test**: `blocks lease activation if contract signatures are incomplete (Incident 05 regression)` & `blocks overlapping active leases for the same unit` in `api.test.ts`, plus `postgres.constraints.test.ts`.
- **Recovery & Prevention**: Revert invalid active leases to `PENDING_SIGNATURE`, collect signatures, and re-run activation.
