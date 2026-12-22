import { describe, expect, it } from 'vitest';
import {
  calculateDepositSettlementCents,
  calculateProratedRentCents,
  formatCurrency,
  hasPermission,
  toMajorUnits,
  toMinorUnits,
  UserRole,
  createPropertySchema,
  createPaymentSchema,
} from '../index.js';

describe('Shared money utilities', () => {
  it('converts between major and minor units accurately', () => {
    expect(toMinorUnits(1999.99)).toBe(199999);
    expect(toMajorUnits(199999)).toBe(1999.99);
    expect(formatCurrency(250000)).toBe('$2,500.00');
  });

  it('calculates prorated rent accurately in cents', () => {
    expect(calculateProratedRentCents(300000, 15, 30)).toBe(150000);
    expect(calculateProratedRentCents(300000, 31, 30)).toBe(300000);
  });

  it('calculates deposit settlement and remaining owed', () => {
    expect(calculateDepositSettlementCents(200000, 50000)).toEqual({
      refundCents: 150000,
      deductionCents: 50000,
      remainingOwedCents: 0,
    });
    expect(calculateDepositSettlementCents(100000, 140000)).toEqual({
      refundCents: 0,
      deductionCents: 100000,
      remainingOwedCents: 40000,
    });
  });
});

describe('RBAC permissions', () => {
  it('grants owners property creation but denies prospective tenants', () => {
    expect(hasPermission(UserRole.OWNER, 'property:create')).toBe(true);
    expect(hasPermission(UserRole.PROSPECTIVE_TENANT, 'property:create')).toBe(false);
    expect(hasPermission(UserRole.ACTIVE_TENANT, 'payment:create')).toBe(true);
    expect(hasPermission(UserRole.FACILITY_MANAGER, 'maintenance:resolve')).toBe(true);
    expect(hasPermission(UserRole.ADMIN, 'admin:audit')).toBe(true);
  });
});

describe('Zod schemas', () => {
  it('validates property coordinates and payment idempotency key', () => {
    expect(
      createPropertySchema.safeParse({
        title: 'Harbor View Residences',
        description: 'Modern waterfront apartment complex with gym and concierge.',
        propertyType: 'APARTMENT',
        addressLine1: '100 Harbor Blvd',
        city: 'Seattle',
        state: 'WA',
        postalCode: '98101',
        latitude: 47.6062,
        longitude: -122.3321,
      }).success
    ).toBe(true);

    expect(
      createPropertySchema.safeParse({
        title: 'Invalid Lat',
        description: 'Invalid coordinates test',
        propertyType: 'APARTMENT',
        addressLine1: '100 Harbor Blvd',
        city: 'Seattle',
        state: 'WA',
        postalCode: '98101',
        latitude: 95,
        longitude: -122.3321,
      }).success
    ).toBe(false);

    expect(
      createPaymentSchema.safeParse({
        leaseId: '550e8400-e29b-41d4-a716-446655440000',
        amountCents: 250000,
        idempotencyKey: 'short',
      }).success
    ).toBe(false);
  });
});
