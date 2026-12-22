# Known Limitations

1. **Sandbox Integrations**: Payment, e-signature, email, and S3 object storage default to local educational sandbox adapters. No real payments or legally binding signatures are created.
2. **Geospatial Approximation**: FastAPI geospatial search uses the spherical Haversine formula (`R = 6371 km`) over candidate listings rather than road-network driving distance or PostGIS polygon queries.
3. **Educational Valuation**: Gross rental yield and 5.5% cap-rate valuation indicators are educational estimates only, not certified appraisals.
4. **Live Environment Verification**: In this local build environment, Docker daemon, PostgreSQL, and Redis were not running locally, so `prisma migrate deploy` and Playwright E2E against a live DB were not executed here (verified via mocked Supertest, Pytest, Vitest, and TypeScript builds; see `docs/evidence/`).
