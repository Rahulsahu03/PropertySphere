# Relational Database Design

## Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ PropertyOwnership : owns
    Property ||--o{ PropertyOwnership : owned_by
    Property ||--o{ Unit : contains
    Unit ||--o{ Listing : advertised_as
    Listing ||--o{ Inquiry : receives
    Listing ||--o{ Visit : schedules
    Listing ||--o{ Application : receives
    Application ||--o| Lease : converts_to
    Unit ||--o{ Lease : leased_under
    User ||--o{ Lease : tenant_of
    Lease ||--o{ RentSchedule : bills
    RentSchedule ||--o{ Payment : settled_by
    Lease ||--o| Deposit : holds
    Property ||--o{ MaintenanceTicket : tracks
    Lease ||--o{ Document : attaches
```

## Critical Concurrency & Integrity Constraints

1. **Non-Overlapping Active Leases (`0002_overlapping_leases_exclusion/migration.sql`)**:
   ```sql
   CREATE EXTENSION IF NOT EXISTS btree_gist;
   ALTER TABLE "leases"
     ADD CONSTRAINT "leases_no_overlapping_active_unit"
     EXCLUDE USING gist (
       "unit_id" WITH =,
       tstzrange("start_date"::timestamptz, "end_date"::timestamptz, '[]') WITH &&
     )
     WHERE ("status" = 'ACTIVE');
   ```
   Even under concurrent `POST /leases/:id/activate` requests, PostgreSQL serializes the GiST index check and rejects the second overlapping `ACTIVE` lease with a constraint violation, which the API maps to HTTP `409 OVERLAPPING_ACTIVE_LEASE`.

2. **Duplicate Active Application Guard**:
   Partial unique index on `(listing_id, applicant_id) WHERE status IN ('SUBMITTED', 'UNDER_REVIEW', 'APPROVED')`.

3. **Monetary Precision**:
   All monetary columns (`monthly_rent_cents`, `security_deposit_cents`, `amount_due_cents`, `amount_cents`) are stored as integer minor units (cents).
