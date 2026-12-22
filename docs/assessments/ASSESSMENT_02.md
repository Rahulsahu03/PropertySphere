# Assessment 02 – Property Backend APIs
- **Objective**: Implement versioned REST APIs (`/api/v1`) for properties, units, listings, inquiries, visits, applications, leases, rent schedules, payments, deposits, documents, and maintenance.
- **Implementation**: `apps/api/src/app.ts`, `apps/api/src/modules/*`, `apps/api/src/middleware/validate.ts`, `errors.ts`.
- **Setup & Run**: `npm --workspace=apps/api run dev` (http://localhost:4000).
- **Tests**: `npm --workspace=apps/api run test` (11/11 Supertest tests passing).
- **Limitations**: None in API contract; DB-backed integration tests require a running PostgreSQL instance.
