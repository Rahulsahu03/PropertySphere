# Assessment 01 – Property Frontend
- **Objective**: Build responsive Next.js App Router portals for all 6 roles, property search, details, map search, and lifecycle workflows.
- **Implementation**: `apps/web/src/app/*`, `apps/web/src/components/AppShell.tsx`, `PropertyCard.tsx`, `UiStates.tsx`, `Providers.tsx`.
- **Setup & Run**: `npm --workspace=apps/web run dev` (http://localhost:3000).
- **Tests**: `npm --workspace=apps/web run test` (3/3 Vitest + RTL tests passing) and `npm --workspace=apps/web run build`.
- **Limitations**: Uses Unsplash stock imagery URLs in seed data; map explorer uses coordinate presets + FastAPI Haversine results rather than a paid Mapbox tile key.
