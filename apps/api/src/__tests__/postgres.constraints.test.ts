import { describe, expect, it } from 'vitest';
import { prisma, LeaseStatus } from '@propertysphere/database';

const runPgTests = process.env.RUN_PG_TESTS === 'true';

describe.skipIf(!runPgTests)('PostgreSQL GiST Exclusion Constraint Integration', () => {
  it('enforces non-overlapping ACTIVE leases at database level', async () => {
    const unit = await prisma.unit.findFirst();
    const tenant = await prisma.user.findFirst({ where: { role: 'ACTIVE_TENANT' } });
    if (!unit || !tenant) throw new Error('Seed data required');

    const start = new Date('2030-01-01T00:00:00Z');
    const end = new Date('2030-12-31T00:00:00Z');

    await prisma.lease.deleteMany({
      where: { unitId: unit.id, startDate: { gte: start } },
    });

    const first = await prisma.lease.create({
      data: {
        unitId: unit.id,
        tenantId: tenant.id,
        startDate: start,
        endDate: end,
        monthlyRentCents: 200000,
        securityDepositCents: 200000,
        status: LeaseStatus.ACTIVE,
      },
    });

    try {
      await expect(
        prisma.lease.create({
          data: {
            unitId: unit.id,
            tenantId: tenant.id,
            startDate: new Date('2030-06-01T00:00:00Z'),
            endDate: new Date('2031-05-31T00:00:00Z'),
            monthlyRentCents: 210000,
            securityDepositCents: 210000,
            status: LeaseStatus.ACTIVE,
          },
        })
      ).rejects.toThrow(/leases_no_overlapping_active_unit/);
    } finally {
      await prisma.lease.delete({ where: { id: first.id } });
    }
  }, 15_000);
});
