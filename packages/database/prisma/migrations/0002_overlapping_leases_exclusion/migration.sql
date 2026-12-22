-- Assessment 03 & 07 Critical Constraint:
-- Prevent overlapping ACTIVE leases for the same unit at the PostgreSQL database level
-- using a GiST exclusion constraint on (unit_id, tstzrange(start_date, end_date, '[]')).

CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "leases"
  ADD CONSTRAINT "leases_valid_date_range"
  CHECK ("end_date" > "start_date");

ALTER TABLE "leases"
  ADD CONSTRAINT "leases_no_overlapping_active_unit"
  EXCLUDE USING gist (
    "unit_id" WITH =,
    tstzrange("start_date"::timestamptz, "end_date"::timestamptz, '[]') WITH &&
  )
  WHERE ("status" = 'ACTIVE');

-- Prevent duplicate active applications from the same applicant on the same listing
CREATE UNIQUE INDEX "applications_no_duplicate_active"
  ON "applications" ("listing_id", "applicant_id")
  WHERE ("status" IN ('SUBMITTED', 'UNDER_REVIEW', 'APPROVED'));
