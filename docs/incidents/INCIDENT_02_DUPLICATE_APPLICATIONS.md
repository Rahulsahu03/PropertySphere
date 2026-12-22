# Incident 02: Duplicate Rental Applications on Double-Click

- **Symptoms**: A prospective tenant double-clicked "Apply Now" and created two `SUBMITTED` applications for the same listing.
- **Reproduction**: Send two concurrent `POST /api/v1/applications` requests with the same `listingId` and user token.
- **Root Cause**: Missing uniqueness constraint for active applications per `(listing_id, applicant_id)`.
- **Safe Investigation**: Query `SELECT listing_id, applicant_id, COUNT(*) FROM applications WHERE status IN ('SUBMITTED','UNDER_REVIEW','APPROVED') GROUP BY 1,2 HAVING COUNT(*) > 1`.
- **Fix**: Added application-level duplicate check in `lifecycle.router.ts` returning `409 DUPLICATE_APPLICATION` AND PostgreSQL partial unique index `applications_no_duplicate_active` in `0002_overlapping_leases_exclusion/migration.sql`.
- **Regression Test**: `blocks duplicate active applications for same listing and applicant (Incident 02 regression)` in `apps/api/src/__tests__/api.test.ts`.
- **Recovery & Prevention**: Mark older duplicate drafts `WITHDRAWN`, keep the earliest submission, and rely on the partial unique index.
