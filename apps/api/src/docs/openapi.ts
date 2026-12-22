export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'PropertySphere REST API',
    version: '1.0.0',
    description:
      'Property Listings, Rental Lifecycle & Facility Management Platform API. Includes RBAC, resource-level ownership checks, idempotent payments, and sandbox integrations.',
  },
  servers: [
    { url: 'http://localhost:4000/api/v1', description: 'Local Development API' },
    { url: 'https://api.propertysphere.example.com/api/v1', description: 'Production Template' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string', example: 'Request body validation failed.' },
            },
          },
          requestId: { type: 'string', format: 'uuid' },
        },
      },
      PaginationMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 20 },
          total: { type: 'integer', example: 42 },
          totalPages: { type: 'integer', example: 3 },
        },
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password', 'fullName'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                  fullName: { type: 'string' },
                  role: { type: 'string', enum: ['PROSPECTIVE_TENANT', 'OWNER', 'BROKER'] },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'User registered with access and refresh tokens' },
          '409': { description: 'Email already exists' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate and receive JWT tokens',
        responses: {
          '200': { description: 'Authenticated' },
          '401': { description: 'Invalid credentials' },
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotate refresh token and issue new access token',
        responses: { '200': { description: 'Tokens rotated' }, '401': { description: 'Token reuse or expired' } },
      },
    },
    '/listings': {
      get: {
        tags: ['Listings'],
        summary: 'Search published property listings with pagination and filters',
        parameters: [
          { name: 'city', in: 'query', schema: { type: 'string' } },
          { name: 'propertyType', in: 'query', schema: { type: 'string' } },
          { name: 'maxRentCents', in: 'query', schema: { type: 'integer' } },
          { name: 'bedrooms', in: 'query', schema: { type: 'integer' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { '200': { description: 'Paginated listings' } },
      },
    },
    '/listings/geospatial': {
      get: {
        tags: ['Listings'],
        summary: 'Geospatial radius search via FastAPI Haversine service',
        parameters: [
          { name: 'lat', in: 'query', required: true, schema: { type: 'number', example: 47.6062 } },
          { name: 'lng', in: 'query', required: true, schema: { type: 'number', example: -122.3321 } },
          { name: 'radiusKm', in: 'query', schema: { type: 'number', default: 50 } },
        ],
        responses: { '200': { description: 'Distance-sorted listings and area analytics' } },
      },
    },
    '/properties': {
      get: {
        tags: ['Properties'],
        summary: 'List properties scoped by role ownership/assignment',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Authorized properties' }, '403': { description: 'Forbidden' } },
      },
      post: {
        tags: ['Properties'],
        summary: 'Create a property (Owner/Admin)',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Property created' } },
      },
    },
    '/applications': {
      post: {
        tags: ['Lifecycle'],
        summary: 'Submit rental application (prevents duplicates)',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Submitted' }, '409': { description: 'Duplicate application' } },
      },
    },
    '/leases/{id}/activate': {
      post: {
        tags: ['Leases'],
        summary: 'Activate signed lease, generate rent schedules & deposit, enforce non-overlap',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Lease activated' },
          '409': { description: 'Overlapping active lease or incomplete contract' },
        },
      },
    },
    '/payments': {
      post: {
        tags: ['Payments'],
        summary: 'Record idempotent sandbox rent payment',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Payment succeeded' }, '200': { description: 'Idempotent replay' } },
      },
    },
    '/maintenance': {
      post: {
        tags: ['Maintenance'],
        summary: 'Create a maintenance ticket',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Ticket created' } },
      },
    },
    '/documents/{id}/signed-url': {
      get: {
        tags: ['Documents'],
        summary: 'Issue short-lived HMAC-signed download URL after authorization check',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Signed URL issued' }, '403': { description: 'Forbidden' } },
      },
    },
  },
};
