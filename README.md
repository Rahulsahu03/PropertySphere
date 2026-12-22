# PropertySphere

**Property Listings, Rental Lifecycle & Facility Management Platform**

PropertySphere is an educational full-stack real-estate SaaS monorepo implementing all 15 mandatory capstone assessments: Next.js App Router frontend, Express.js REST API, PostgreSQL + Prisma ORM with database-level non-overlapping active lease constraints, Python FastAPI analytics & geospatial search, BullMQ background worker, Docker Compose stack, GitHub Actions CI/CD, and incident simulations.

## Project Structure

```text
apps/
  web/                  # Next.js 14 App Router, Tailwind CSS, TanStack Query, RHF + Zod
  api/                  # Express.js REST API v1, JWT + RBAC, OpenAPI/Swagger, Supertest
  worker/               # BullMQ + Redis background jobs (overdue rent sweep, notifications)
services/
  property-analytics/   # Python 3.11 FastAPI (Decimal analytics & Haversine geospatial search)
packages/
  shared/               # Shared Zod schemas, RBAC permission matrix, integer-cents money helpers
  database/             # Prisma schema, SQL migrations (GiST exclusion constraint), seed script
docs/
  assessments/          # Individual documentation for Assessments 01-15
  deployment/           # Nginx HTTPS reverse proxy, PostgreSQL backup & restore scripts
  evidence/             # Captured test logs
  incidents/            # 5 reproducible synthetic incident simulations & postmortems
  postman/              # Importable Postman collection & environment
tests/
  e2e/                  # Playwright end-to-end specs
```

## Quick Start (Local Development)

### Prerequisites
- Node.js >= 20, npm >= 10
- Python >= 3.11
- PostgreSQL 16 & Redis 7 (or Docker Desktop)

### 1. Environment Setup
```bash
cp .env.example .env
npm install
```

### 2. Start Infrastructure & Run Migrations
```bash
docker compose up -d postgres redis
npm run db:generate
npm run db:migrate
npm run db:seed
```

### 3. Start Services
```bash
# Terminal 1: FastAPI Analytics & Geospatial
cd services/property-analytics && pip install -r requirements.txt && uvicorn app.main:app --port 8000

# Terminal 2: Express API
npm run dev:api

# Terminal 3: BullMQ Worker
npm run dev:worker

# Terminal 4: Next.js Frontend
npm run dev:web
```

### Local URLs
- Web App: http://localhost:3000
- REST API v1: http://localhost:4000/api/v1
- Swagger UI: http://localhost:4000/api/docs
- FastAPI Docs: http://localhost:8000/docs

### 4. Verification Commands
```bash
npm run typecheck
npm test
cd services/property-analytics && pytest -v
npm run build
```

See [DEMO_GUIDE.md](docs/DEMO_GUIDE.md) for local-only demo credentials, and [ASSESSMENT_MATRIX.md](docs/ASSESSMENT_MATRIX.md) for the complete 01–15 mapping.
