# Testing Strategy & Verification

## Test Suites
1. **Shared Package (`packages/shared`)**: Vitest unit tests for integer-cents money helpers, proration, deposit settlement, RBAC matrix, and Zod schemas.
2. **Express API (`apps/api`)**: Vitest + Supertest suite covering health/readiness, OpenAPI, RBAC, cross-owner IDOR prevention, document authorization, duplicate applications, incomplete contract activation, overlapping leases, payment idempotency, maintenance transitions, and HMAC webhook verification.
3. **PostgreSQL Constraints (`apps/api/src/__tests__/postgres.constraints.test.ts`)**: Live PostgreSQL GiST exclusion constraint test (runs when `RUN_PG_TESTS=true` against a migrated DB).
4. **Python FastAPI (`services/property-analytics`)**: Pytest + FastAPI TestClient covering internal API key auth, `Decimal` yield/occupancy/arrears math, validation errors, Haversine accuracy, and 500-candidate geospatial benchmark.
5. **Frontend (`apps/web`)**: Vitest + React Testing Library component tests.
6. **E2E (`tests/e2e`)**: Playwright browser tests for landing, search, login, and owner dashboard.

## Commands
```bash
npm test
cd services/property-analytics && pytest -v
npx playwright test
```
