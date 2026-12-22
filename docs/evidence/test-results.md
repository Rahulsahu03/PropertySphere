# Captured Test & Build Verification Results

Captured from actual local execution on `2026-12-22`:

- `npm run typecheck` (`shared`, `api`, `worker`, `web`): **PASSED** (0 errors)
- `npm run lint` (`shared`, `api`, `web`): **PASSED** (0 errors)
- `npm run test:shared` (`packages/shared/src/__tests__/shared.test.ts`): **5 passed** (Vitest)
- `npm run test:api` (`apps/api/src/__tests__/api.test.ts`): **11 passed** (Vitest + Supertest with mocked Prisma); `postgres.constraints.test.ts` **1 skipped** (requires `RUN_PG_TESTS=true` with live PostgreSQL)
- `npm run test:web` (`apps/web/src/__tests__/web.test.tsx`): **3 passed** (Vitest + React Testing Library)
- `python -m pytest -v` (`services/property-analytics/tests/test_analytics_and_geo.py`): **7 passed** (FastAPI TestClient + HTTPX)
- `npm run build` (`shared`, `database`, `api`, `worker`, `web`): **PASSED** (25/25 Next.js App Router pages compiled)
