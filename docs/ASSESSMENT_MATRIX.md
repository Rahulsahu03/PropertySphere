# PropertySphere Assessment Matrix (01–15)

| # | Assessment | Primary Implementation | Verification / Evidence | Doc |
| :--- | :--- | :--- | :--- | :--- |
| 01 | Property Frontend | `apps/web/src/app/*`, `apps/web/src/components/*` | `npm --workspace=apps/web run test` & `build` | [ASSESSMENT_01.md](assessments/ASSESSMENT_01.md) |
| 02 | Property Backend APIs | `apps/api/src/modules/*`, `apps/api/src/app.ts` | `npm --workspace=apps/api run test` (Supertest) | [ASSESSMENT_02.md](assessments/ASSESSMENT_02.md) |
| 03 | Relational Database | `packages/database/prisma/schema.prisma`, `migrations/0001_init`, `0002_overlapping_leases_exclusion` | Prisma generate + SQL GiST constraint + `postgres.constraints.test.ts` | [ASSESSMENT_03.md](assessments/ASSESSMENT_03.md) |
| 04 | Property Authorization | `apps/api/src/middleware/auth.ts`, `ownership.ts`, `packages/shared/src/roles.ts` | Supertest IDOR & RBAC tests | [ASSESSMENT_04.md](assessments/ASSESSMENT_04.md) |
| 05 | Python Property Analytics | `services/property-analytics/app/main.py` | `pytest -v` (Decimal precision tests) | [ASSESSMENT_05.md](assessments/ASSESSMENT_05.md) |
| 06 | FastAPI Geospatial Search | `services/property-analytics/app/main.py`, `apps/api/src/integrations/analyticsClient.ts` | `pytest -v` (Haversine & 500-item benchmark) | [ASSESSMENT_06.md](assessments/ASSESSMENT_06.md) |
| 07 | Rental Lifecycle Engine | `apps/api/src/modules/lifecycle/*`, `leases/*`, `payments/*` | Supertest lifecycle, overlap & idempotency tests | [ASSESSMENT_07.md](assessments/ASSESSMENT_07.md) |
| 08 | Property Integrations | `apps/api/src/integrations/*`, `webhooks.router.ts`, `apps/worker/src/worker.ts` | HMAC webhook & sandbox tests | [ASSESSMENT_08.md](assessments/ASSESSMENT_08.md) |
| 09 | Docker Property Stack | `docker-compose.yml`, `docker-compose.prod.yml`, `*/Dockerfile` | Non-root containers & healthchecks | [ASSESSMENT_09.md](assessments/ASSESSMENT_09.md) |
| 10 | Git Collaboration | `CONTRIBUTING.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `ISSUE_TEMPLATE/*` | Templates & governance docs | [ASSESSMENT_10.md](assessments/ASSESSMENT_10.md) |
| 11 | Property CI/CD | `.github/workflows/ci.yml`, `.github/workflows/cd.yml` | Automated lint, test, build & gated release | [ASSESSMENT_11.md](assessments/ASSESSMENT_11.md) |
| 12 | Property Workflow Testing | `packages/shared/src/__tests__`, `apps/api/src/__tests__`, `apps/web/src/__tests__`, `tests/e2e` | Vitest, Supertest, Pytest, Playwright | [ASSESSMENT_12.md](assessments/ASSESSMENT_12.md) |
| 13 | Property API Documentation | `apps/api/src/docs/openapi.ts`, `docs/postman/*` | Swagger UI `/api/docs` & Postman collection | [ASSESSMENT_13.md](assessments/ASSESSMENT_13.md) |
| 14 | Property Deployment | `docs/deployment/nginx.conf`, `backup.sh`, `restore.sh`, `docs/DEPLOYMENT.md` | Reverse proxy + backup/restore scripts | [ASSESSMENT_14.md](assessments/ASSESSMENT_14.md) |
| 15 | Property Incident Simulation | `docs/incidents/INCIDENT_01..05.md` + regression tests in `api.test.ts` | Reproducible RCA & passing regression tests | [ASSESSMENT_15.md](assessments/ASSESSMENT_15.md) |
