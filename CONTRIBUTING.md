# Contributing to PropertySphere

## Branching & Protected Branches
- `main`: Protected production branch. Direct pushes disabled. Requires 1+ approving review and passing CI (`node-quality-and-tests`, `python-analytics-tests`, `migration-and-docker-build`).
- `develop`: Integration branch for feature PRs (`feat/*`, `fix/*`, `docs/*`).

### Manual GitHub Setup Steps (Repository Admin)
1. Go to **Settings -> Branches -> Add branch protection rule** for `main`.
2. Enable **Require a pull request before merging** (1 approval) and **Require status checks to pass**.
3. Go to **Settings -> Environments -> production** and add required reviewers for manual release approval.

## Migration Review Checklist
- [ ] All schema changes have an accompanying SQL migration in `packages/database/prisma/migrations/`.
- [ ] No destructive `DROP COLUMN` or `DROP TABLE` without a two-phase deprecation plan.
- [ ] Foreign keys and indexes match query patterns.
- [ ] `leases_no_overlapping_active_unit` GiST exclusion constraint remains intact.
- [ ] Tested against a fresh PostgreSQL instance (`npx prisma migrate deploy`).

## Semantic Versioning & Release Strategy
- Follow SemVer (`MAJOR.MINOR.PATCH`), e.g., `v1.0.0`.
- Tag releases on `main` (`git tag -a v1.0.0 -m "Release v1.0.0" && git push origin v1.0.0`) to trigger the manually approved production CD workflow.
