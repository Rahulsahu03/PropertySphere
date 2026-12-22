# API Documentation & Postman

- **Interactive Swagger UI**: `http://localhost:4000/api/docs`
- **OpenAPI 3.0.3 JSON**: `http://localhost:4000/api/openapi.json`
- **Postman Collection**: [PropertySphere.postman_collection.json](postman/PropertySphere.postman_collection.json)
- **Postman Environment**: [PropertySphere.postman_environment.json](postman/PropertySphere.postman_environment.json)

## Response Envelope
All responses include `requestId` (mirrored in `X-Request-Id`):
```json
{
  "success": true,
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 10, "totalPages": 1 },
  "requestId": "uuid"
}
```
Errors never expose stack traces or SQL internals:
```json
{
  "success": false,
  "error": { "code": "OVERLAPPING_ACTIVE_LEASE", "message": "..." },
  "requestId": "uuid"
}
```
