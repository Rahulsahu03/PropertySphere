import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPrisma = vi.hoisted(() => ({
  $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
  $transaction: vi.fn(),
  user: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  refreshToken: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  property: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn() },
  propertyOwnership: { findUnique: vi.fn(), create: vi.fn() },
  brokerAssignment: { findUnique: vi.fn() },
  facilityAssignment: { findUnique: vi.fn() },
  unit: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
  listing: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), count: vi.fn() },
  listingHistory: { create: vi.fn() },
  application: { findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  lease: { findFirst: vi.fn(), findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
  rentSchedule: { createMany: vi.fn(), findUnique: vi.fn(), update: vi.fn(), findMany: vi.fn() },
  payment: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn() },
  deposit: { findUnique: vi.fn(), upsert: vi.fn(), update: vi.fn(), findMany: vi.fn() },
  maintenanceTicket: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), findMany: vi.fn() },
  document: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn() },
  notification: { create: vi.fn(), findMany: vi.fn(), updateMany: vi.fn() },
  auditLog: { create: vi.fn(), findMany: vi.fn() },
  webhookEvent: { findUnique: vi.fn(), create: vi.fn() },
}));

vi.mock('@propertysphere/database', () => ({
  prisma: mockPrisma,
  UserRole: {
    OWNER: 'OWNER',
    BROKER: 'BROKER',
    PROSPECTIVE_TENANT: 'PROSPECTIVE_TENANT',
    ACTIVE_TENANT: 'ACTIVE_TENANT',
    FACILITY_MANAGER: 'FACILITY_MANAGER',
    ADMIN: 'ADMIN',
  },
  ListingStatus: { DRAFT: 'DRAFT', PUBLISHED: 'PUBLISHED', PAUSED: 'PAUSED', CLOSED: 'CLOSED' },
  ApplicationStatus: { SUBMITTED: 'SUBMITTED', UNDER_REVIEW: 'UNDER_REVIEW', APPROVED: 'APPROVED', REJECTED: 'REJECTED', WITHDRAWN: 'WITHDRAWN' },
  LeaseStatus: { DRAFT: 'DRAFT', PENDING_SIGNATURE: 'PENDING_SIGNATURE', ACTIVE: 'ACTIVE', RENEWED: 'RENEWED', TERMINATED: 'TERMINATED', EXPIRED: 'EXPIRED' },
  UnitStatus: { AVAILABLE: 'AVAILABLE', RESERVED: 'RESERVED', OCCUPIED: 'OCCUPIED', MAINTENANCE: 'MAINTENANCE' },
  RentScheduleStatus: { UPCOMING: 'UPCOMING', DUE: 'DUE', PAID: 'PAID', OVERDUE: 'OVERDUE', PARTIAL: 'PARTIAL' },
  PaymentStatus: { PENDING: 'PENDING', SUCCEEDED: 'SUCCEEDED', FAILED: 'FAILED', REFUNDED: 'REFUNDED' },
  DepositStatus: { HELD: 'HELD', PARTIAL_DEDUCTION: 'PARTIAL_DEDUCTION', REFUNDED: 'REFUNDED', FORFEITED: 'FORFEITED' },
  MaintenanceStatus: { OPEN: 'OPEN', ASSIGNED: 'ASSIGNED', IN_PROGRESS: 'IN_PROGRESS', RESOLVED: 'RESOLVED', CLOSED: 'CLOSED' },
}));

import { createApp } from '../app.js';
import { env } from '../config/env.js';

const app = createApp();

function makeToken(user: { id: string; email: string; role: string; fullName: string }) {
  return jwt.sign(user, env.jwtAccessSecret, { expiresIn: '15m' });
}

const OWNER_1 = { id: '11111111-1111-4111-8111-111111111111', email: 'owner1@test.local', role: 'OWNER', fullName: 'Owner One' };
const OWNER_2 = { id: '22222222-2222-4222-8222-222222222222', email: 'owner2@test.local', role: 'OWNER', fullName: 'Owner Two' };
const TENANT_1 = { id: '33333333-3333-4333-8333-333333333333', email: 'tenant1@test.local', role: 'ACTIVE_TENANT', fullName: 'Tenant One' };
const PROSPECT_1 = { id: '44444444-4444-4444-8444-444444444444', email: 'prospect1@test.local', role: 'PROSPECTIVE_TENANT', fullName: 'Prospect One' };

beforeEach(() => {
  vi.clearAllMocks();
  mockPrisma.$transaction.mockImplementation(async (fn: (tx: typeof mockPrisma) => Promise<unknown>) => fn(mockPrisma));
});

describe('Health, Readiness, and OpenAPI', () => {
  it('returns 200 on /health, /ready, and /api/openapi.json', async () => {
    const h = await request(app).get('/health');
    expect(h.status).toBe(200);
    expect(h.body.success).toBe(true);
    expect(h.headers['x-request-id']).toBeDefined();

    const r = await request(app).get('/ready');
    expect(r.status).toBe(200);

    const spec = await request(app).get('/api/openapi.json');
    expect(spec.status).toBe(200);
    expect(spec.body.openapi).toBe('3.0.3');
  });
});

describe('Assessment 04: Authorization & IDOR Prevention', () => {
  it('rejects unauthenticated access to protected endpoints', async () => {
    const res = await request(app).get('/api/v1/properties');
    expect(res.status).toBe(401);
  });

  it('denies prospective tenant from creating a property', async () => {
    const res = await request(app)
      .post('/api/v1/properties')
      .set('Authorization', `Bearer ${makeToken(PROSPECT_1)}`)
      .send({
        title: 'Test Property',
        description: 'A long enough description for test property.',
        propertyType: 'APARTMENT',
        addressLine1: '100 Main St',
        city: 'Seattle',
        state: 'WA',
        postalCode: '98101',
        latitude: 47.6,
        longitude: -122.3,
      });
    expect(res.status).toBe(403);
  });

  it('prevents cross-owner IDOR access on property details', async () => {
    mockPrisma.propertyOwnership.findUnique.mockResolvedValueOnce(null);
    const res = await request(app)
      .get('/api/v1/properties/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
      .set('Authorization', `Bearer ${makeToken(OWNER_2)}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN_PROPERTY_ACCESS');
  });

  it('prevents unauthorized access to private documents (Incident 04 regression)', async () => {
    mockPrisma.document.findUnique.mockResolvedValueOnce({
      id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      uploadedById: OWNER_1.id,
      property: { owners: [{ ownerId: OWNER_1.id }], facilityAssignments: [] },
      lease: { tenantId: TENANT_1.id },
      application: null,
    });
    const res = await request(app)
      .get('/api/v1/documents/dddddddd-dddd-4ddd-8ddd-dddddddddddd/signed-url')
      .set('Authorization', `Bearer ${makeToken(PROSPECT_1)}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN_DOCUMENT_ACCESS');
  });
});

describe('Assessment 07 & 12: Rental Lifecycle, Overlap, Duplicates & Idempotency', () => {
  it('blocks duplicate active applications for same listing and applicant (Incident 02 regression)', async () => {
    mockPrisma.listing.findUnique.mockResolvedValueOnce({
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      unit: { id: 'u1', status: 'AVAILABLE' },
    });
    mockPrisma.application.findFirst.mockResolvedValueOnce({ id: 'existing-app', status: 'SUBMITTED' });

    const res = await request(app)
      .post('/api/v1/applications')
      .set('Authorization', `Bearer ${makeToken(PROSPECT_1)}`)
      .send({
        listingId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
        desiredMoveInDate: new Date().toISOString(),
        leaseTermMonths: 12,
        monthlyIncomeCents: 800000,
        employmentInfo: 'Engineer at Tech Co',
      });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_APPLICATION');
  });

  it('blocks lease activation if contract signatures are incomplete (Incident 05 regression)', async () => {
    mockPrisma.lease.findUnique.mockResolvedValueOnce({
      id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      unitId: 'u1',
      tenantId: TENANT_1.id,
      status: 'PENDING_SIGNATURE',
      signedByTenantAt: new Date(),
      signedByOwnerAt: null,
      unit: { propertyId: 'p1', property: { owners: [{ ownerId: OWNER_1.id }] } },
    });
    mockPrisma.propertyOwnership.findUnique.mockResolvedValueOnce({ propertyId: 'p1', ownerId: OWNER_1.id });

    const res = await request(app)
      .post('/api/v1/leases/cccccccc-cccc-4ccc-8ccc-cccccccccccc/activate')
      .set('Authorization', `Bearer ${makeToken(OWNER_1)}`);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONTRACT_INCOMPLETE');
  });

  it('blocks overlapping active leases for the same unit', async () => {
    mockPrisma.lease.findUnique.mockResolvedValueOnce({
      id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      unitId: 'u1',
      tenantId: TENANT_1.id,
      status: 'PENDING_SIGNATURE',
      startDate: new Date('2026-01-01T00:00:00Z'),
      endDate: new Date('2026-12-31T00:00:00Z'),
      signedByTenantAt: new Date(),
      signedByOwnerAt: new Date(),
      unit: { propertyId: 'p1', property: { owners: [{ ownerId: OWNER_1.id }] } },
    });
    mockPrisma.propertyOwnership.findUnique.mockResolvedValueOnce({ propertyId: 'p1', ownerId: OWNER_1.id });
    mockPrisma.lease.findFirst.mockResolvedValueOnce({ id: 'other-active-lease', status: 'ACTIVE' });

    const res = await request(app)
      .post('/api/v1/leases/cccccccc-cccc-4ccc-8ccc-cccccccccccc/activate')
      .set('Authorization', `Bearer ${makeToken(OWNER_1)}`);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('OVERLAPPING_ACTIVE_LEASE');
  });

  it('returns idempotent replay on duplicate payment idempotencyKey (Incident 03 regression)', async () => {
    mockPrisma.payment.findUnique.mockResolvedValueOnce({
      id: 'pay-1',
      amountCents: 245000,
      status: 'SUCCEEDED',
      idempotencyKey: 'idem-key-123456',
    });

    const res = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${makeToken(TENANT_1)}`)
      .send({
        leaseId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        amountCents: 245000,
        idempotencyKey: 'idem-key-123456',
      });
    expect(res.status).toBe(200);
    expect(res.body.data.idempotentReplay).toBe(true);
  });

  it('rejects invalid maintenance status transition (CLOSED -> OPEN)', async () => {
    mockPrisma.maintenanceTicket.findUnique.mockResolvedValueOnce({
      id: 't1',
      propertyId: 'p1',
      status: 'CLOSED',
    });
    mockPrisma.propertyOwnership.findUnique.mockResolvedValueOnce({ propertyId: 'p1', ownerId: OWNER_1.id });

    const res = await request(app)
      .patch('/api/v1/maintenance/t1')
      .set('Authorization', `Bearer ${makeToken(OWNER_1)}`)
      .send({ status: 'OPEN' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('verifies webhook HMAC signatures and rejects forged payloads', async () => {
    const payload = { eventId: 'evt-001', eventType: 'payment.succeeded' };
    const badRes = await request(app)
      .post('/api/v1/webhooks/payment')
      .set('X-Sandbox-Signature', 'forged')
      .send(payload);
    expect(badRes.status).toBe(401);

    const validSig = crypto
      .createHmac('sha256', env.paymentWebhookSecret)
      .update(JSON.stringify(payload))
      .digest('hex');

    mockPrisma.webhookEvent.findUnique.mockResolvedValueOnce(null);
    mockPrisma.webhookEvent.create.mockResolvedValueOnce({ id: 'w1', ...payload });

    const goodRes = await request(app)
      .post('/api/v1/webhooks/payment')
      .set('X-Sandbox-Signature', validSig)
      .send(payload);
    expect(goodRes.status).toBe(201);
  });
});
