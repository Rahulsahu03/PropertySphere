# Local Demo Guide (Non-Production Only)

> **Warning**: Demo credentials are only created when `NODE_ENV !== 'production'` and `ENABLE_DEMO_SEED=true`. Never enable demo seeding in production.

All seeded demo accounts share the local password: **`DemoPass123!`**

| Role | Email | Portal Route |
| :--- | :--- | :--- |
| Property Owner | `owner@propertysphere.local` | `/dashboard/owner` |
| Second Owner (IDOR test) | `owner2@propertysphere.local` | `/dashboard/owner` |
| Broker | `broker@propertysphere.local` | `/dashboard/broker` |
| Prospective Tenant | `prospect@propertysphere.local` | `/dashboard/tenant` |
| Active Tenant | `tenant@propertysphere.local` | `/dashboard/tenant` |
| Facility Manager | `facility@propertysphere.local` | `/dashboard/facility` |
| Administrator | `admin@propertysphere.local` | `/dashboard/admin` |
