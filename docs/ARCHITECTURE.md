# System Architecture

## 1. High-Level Component Architecture

```mermaid
flowchart LR
    Client["Browser (Next.js 14 App Router)"] -->|HTTPS / REST| Proxy["Nginx Reverse Proxy"]
    Proxy -->|"/api/*"| API["Express.js API v1 (Node 20)"]
    Proxy -->|"/*"| Web["Next.js Web Server"]
    API -->|Prisma ORM| PG[("PostgreSQL 16 + btree_gist")]
    API -->|HTTP + X-Internal-Api-Key| Py["FastAPI Analytics & Geospatial"]
    API -->|BullMQ Jobs| Redis[("Redis 7")]
    Worker["BullMQ Worker"] -->|Consume Jobs| Redis
    Worker -->|Update Schedules| PG
    API -->|Signed URLs / Sandbox| Storage["Private Object Storage / Sandbox"]
```

## 2. Service Data Ownership
- **PostgreSQL (via Prisma)**: System of record for Users, Properties, Units, Listings, Applications, Leases, RentSchedules, Payments, Deposits, MaintenanceTickets, Documents, Notifications, AuditLogs, and WebhookEvents.
- **FastAPI (`services/property-analytics`)**: Stateless compute service. Receives sanitized inputs from the Express API; owns no persistent business tables.
- **Redis**: Ephemeral queue & cache state for BullMQ jobs.

## 3. Rental Lifecycle State Machine

```mermaid
flowchart TD
    L["Listing (PUBLISHED)"] --> I["Inquiry (OPEN -> RESPONDED)"]
    L --> V["Site Visit (REQUESTED -> CONFIRMED -> COMPLETED)"]
    L --> A["Application (SUBMITTED -> UNDER_REVIEW)"]
    A -->|Owner/Admin Approval| AP["APPROVED (Unit -> RESERVED)"]
    A -->|Rejected| RJ["REJECTED"]
    AP --> LD["Lease (DRAFT -> PENDING_SIGNATURE)"]
    LD -->|Tenant & Owner Sign| LA["Lease (ACTIVE) + Unit OCCUPIED"]
    LA --> RS["Rent Schedules + Deposit HELD"]
    RS --> P["Payment (Idempotent Sandbox)"]
    LA -->|Renewal| RN["New Lease ACTIVE (Old -> RENEWED)"]
    LA -->|Termination| TM["TERMINATED + Unit AVAILABLE + Deposit Settled"]
```

## 4. Lease Activation Sequence

```mermaid
sequenceDiagram
    participant Owner
    participant API as Express API
    participant DB as PostgreSQL (Tx)
    participant Notify as Notification/Audit

    Owner->>API: POST /api/v1/leases/:id/activate
    API->>API: Verify JWT + OWNER/ADMIN + Property Ownership
    API->>DB: BEGIN TRANSACTION
    API->>DB: Check signedByTenantAt & signedByOwnerAt
    API->>DB: Check no overlapping ACTIVE lease on unitId
    API->>DB: UPDATE leases SET status='ACTIVE' (GiST Exclusion Guard)
    API->>DB: UPDATE units SET status='OCCUPIED'
    API->>DB: INSERT rent_schedules (skipDuplicates)
    API->>DB: UPSERT deposits (status='HELD')
    API->>DB: INSERT audit_logs (LEASE_ACTIVATED)
    DB-->>API: COMMIT
    API->>Notify: Dispatch EMAIL_SANDBOX notification
    API-->>Owner: 200 OK (Activated Lease)
```
