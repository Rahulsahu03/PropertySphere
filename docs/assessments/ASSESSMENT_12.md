# Assessment 12 – Property Workflow Testing
- **Objective**: Test overlapping leases, ownership authorization, duplicate applications, rent math, renewals, deposits, payment idempotency, maintenance transitions, and failure paths.
- **Implementation**: `packages/shared/src/__tests__/shared.test.ts`, `apps/api/src/__tests__/api.test.ts`, `postgres.constraints.test.ts`, `apps/web/src/__tests__/web.test.tsx`, `services/property-analytics/tests/test_analytics_and_geo.py`, `tests/e2e/propertysphere.spec.ts`.
- **Commands**: `npm test` and `cd services/property-analytics && pytest -v`.
