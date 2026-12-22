# Assessment 03 – Property Relational Database
- **Objective**: Model full rental domain in PostgreSQL with Prisma ORM, migrations, foreign keys, indexes, and DB-level non-overlapping active lease constraint.
- **Implementation**: `packages/database/prisma/schema.prisma`, `migrations/0001_init/migration.sql`, `migrations/0002_overlapping_leases_exclusion/migration.sql`, `packages/database/src/seed.ts`.
- **Setup & Run**: `npm run db:generate && npm run db:migrate && npm run db:seed`.
- **Tests**: `apps/api/src/__tests__/postgres.constraints.test.ts` (requires `RUN_PG_TESTS=true` with live PostgreSQL).
- **Limitations**: Live PostgreSQL was not running in the build sandbox, so `prisma migrate deploy` is verified by SQL inspection and CI configuration.
