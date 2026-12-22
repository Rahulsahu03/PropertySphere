# Incident 04: Private Document Exposure (IDOR)

- **Symptoms**: An authenticated user attempted to fetch a signed download URL for another tenant's lease contract by guessing the document UUID.
- **Reproduction**: Call `GET /api/v1/documents/:id/signed-url` with a `PROSPECTIVE_TENANT` token for a document belonging to `OWNER_1` / `TENANT_1`.
- **Root Cause**: Endpoint previously checked only `authenticate` without verifying document-to-user/lease/property ownership.
- **Safe Investigation**: Review `audit_logs` and access logs for `200` responses on `/documents/*/signed-url` where `actorId` is not a stakeholder.
- **Fix**: Enforced `assertDocumentAccess(req.user!, docId)` in `apps/api/src/middleware/ownership.ts` and HMAC-SHA256 expiring download signatures (`ttlSeconds = 300`).
- **Regression Test**: `prevents unauthorized access to private documents (Incident 04 regression)` in `apps/api/src/__tests__/api.test.ts`.
- **Recovery & Prevention**: Rotate `JWT_ACCESS_SECRET` to invalidate any outstanding signed URLs; enforce `assertDocumentAccess` on all document endpoints.
