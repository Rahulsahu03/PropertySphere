import { Router } from 'express';
import {
  prisma,
  ApplicationStatus,
  DepositStatus,
  LeaseStatus,
  RentScheduleStatus,
  UnitStatus,
  UserRole as DbUserRole,
} from '@propertysphere/database';
import { createLeaseSchema, renewLeaseSchema, UserRole } from '@propertysphere/shared';
import { createSandboxEnvelope } from '../../integrations/esign.js';
import { dispatchNotification } from '../../integrations/notifications.js';
import { AppError, sendSuccess } from '../../lib/errors.js';
import { authenticate, requirePermission } from '../../middleware/auth.js';
import { assertLeaseAccess, assertPropertyOwnerOrAdmin } from '../../middleware/ownership.js';
import { validateBody } from '../../middleware/validate.js';

export const leasesRouter = Router();
leasesRouter.use(authenticate);

function buildMonthlySchedules(leaseId: string, startDate: Date, endDate: Date, monthlyRentCents: number, dueDayOfMonth: number) {
  const schedules: Array<{
    leaseId: string;
    periodStart: Date;
    periodEnd: Date;
    dueDate: Date;
    amountDueCents: number;
    status: RentScheduleStatus;
  }> = [];

  const cursor = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1));
  const endLimit = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), 1));

  while (cursor <= endLimit && schedules.length < 60) {
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth();
    const periodStart = new Date(Date.UTC(year, month, 1));
    const periodEnd = new Date(Date.UTC(year, month + 1, 0));
    const dueDate = new Date(Date.UTC(year, month, Math.min(dueDayOfMonth, 28)));

    schedules.push({
      leaseId,
      periodStart,
      periodEnd,
      dueDate,
      amountDueCents: monthlyRentCents,
      status: schedules.length === 0 ? RentScheduleStatus.DUE : RentScheduleStatus.UPCOMING,
    });

    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return schedules;
}

leasesRouter.get('/', async (req, res, next) => {
  try {
    const role = req.user!.role;
    const where: Record<string, unknown> = {};
    if (role === UserRole.ACTIVE_TENANT || role === UserRole.PROSPECTIVE_TENANT) {
      where.tenantId = req.user!.id;
    } else if (role === UserRole.OWNER) {
      where.unit = { property: { owners: { some: { ownerId: req.user!.id } } } };
    } else if (role !== UserRole.ADMIN) {
      throw new AppError(403, 'FORBIDDEN_ROLE', 'Not authorized to list leases.');
    }

    const leases = await prisma.lease.findMany({
      where,
      include: {
        unit: { include: { property: true } },
        tenant: { select: { id: true, fullName: true, email: true } },
        deposit: true,
        rentSchedules: { orderBy: { dueDate: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, leases);
  } catch (err) {
    return next(err);
  }
});

leasesRouter.get('/:id', async (req, res, next) => {
  try {
    const lease = await assertLeaseAccess(req.user!, String(req.params.id));
    const full = await prisma.lease.findUnique({
      where: { id: lease.id },
      include: {
        unit: { include: { property: true } },
        tenant: { select: { id: true, fullName: true, email: true } },
        occupants: true,
        rentSchedules: { orderBy: { dueDate: 'asc' } },
        payments: { orderBy: { createdAt: 'desc' } },
        deposit: true,
      },
    });
    return sendSuccess(res, full);
  } catch (err) {
    return next(err);
  }
});

leasesRouter.post('/', requirePermission('lease:create'), validateBody(createLeaseSchema), async (req, res, next) => {
  try {
    const application = await prisma.application.findUnique({
      where: { id: req.body.applicationId },
      include: { listing: { include: { unit: true } }, applicant: true },
    });
    if (!application) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found.');
    if (application.status !== ApplicationStatus.APPROVED) {
      throw new AppError(409, 'APPLICATION_NOT_APPROVED', 'Cannot create a lease until the application is APPROVED.');
    }

    await assertPropertyOwnerOrAdmin(req.user!, application.listing.unit.propertyId);

    const startDate = new Date(req.body.startDate);
    const endDate = new Date(req.body.endDate);
    if (endDate <= startDate) {
      throw new AppError(400, 'INVALID_DATE_RANGE', 'Lease endDate must be after startDate.');
    }

    const lease = await prisma.$transaction(async (tx) => {
      const created = await tx.lease.create({
        data: {
          unitId: application.listing.unitId,
          tenantId: application.applicantId,
          applicationId: application.id,
          startDate,
          endDate,
          monthlyRentCents: req.body.monthlyRentCents,
          securityDepositCents: req.body.securityDepositCents,
          dueDayOfMonth: req.body.dueDayOfMonth,
          status: LeaseStatus.DRAFT,
          occupants: {
            create: [{ fullName: application.applicant.fullName, relationship: 'Primary Tenant', isPrimary: true }],
          },
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: 'LEASE_DRAFT_CREATED',
          entityType: 'Lease',
          entityId: created.id,
          correlationId: res.locals.requestId,
        },
      });
      return created;
    });

    return sendSuccess(res, lease, 201);
  } catch (err) {
    return next(err);
  }
});

leasesRouter.post('/:id/send-contract', requirePermission('lease:create'), async (req, res, next) => {
  try {
    const lease = await assertLeaseAccess(req.user!, String(req.params.id));
    if (lease.status !== LeaseStatus.DRAFT) {
      throw new AppError(409, 'INVALID_LEASE_STATE', 'Only DRAFT leases can be sent for signature.');
    }
    const tenant = await prisma.user.findUnique({ where: { id: lease.tenantId } });
    const envelope = await createSandboxEnvelope(lease.id, tenant?.email ?? 'tenant@local', req.user!.email);

    const updated = await prisma.lease.update({
      where: { id: lease.id },
      data: {
        status: LeaseStatus.PENDING_SIGNATURE,
        esignEnvelopeId: envelope.envelopeId,
      },
    });

    return sendSuccess(res, { lease: updated, envelope });
  } catch (err) {
    return next(err);
  }
});

leasesRouter.post('/:id/sign', async (req, res, next) => {
  try {
    const lease = await assertLeaseAccess(req.user!, String(req.params.id));
    if (lease.status !== LeaseStatus.PENDING_SIGNATURE && lease.status !== LeaseStatus.DRAFT) {
      throw new AppError(409, 'INVALID_LEASE_STATE', 'Lease is not awaiting signature.');
    }

    const now = new Date();
    const isTenant = lease.tenantId === req.user!.id;
    const updated = await prisma.lease.update({
      where: { id: lease.id },
      data: isTenant ? { signedByTenantAt: now } : { signedByOwnerAt: now },
    });

    return sendSuccess(res, {
      lease: updated,
      isLegallyBinding: false,
      notice: 'Sandbox signature recorded for educational workflow.',
    });
  } catch (err) {
    return next(err);
  }
});

leasesRouter.post('/:id/activate', requirePermission('lease:activate'), async (req, res, next) => {
  try {
    const lease = await assertLeaseAccess(req.user!, String(req.params.id));
    await assertPropertyOwnerOrAdmin(req.user!, lease.unit.propertyId);

    if (lease.status === LeaseStatus.ACTIVE) {
      throw new AppError(409, 'ALREADY_ACTIVE', 'Lease is already active.');
    }
    if (!lease.signedByTenantAt || !lease.signedByOwnerAt) {
      throw new AppError(409, 'CONTRACT_INCOMPLETE', 'Both tenant and owner must sign the contract before lease activation.');
    }

    const activated = await prisma.$transaction(async (tx) => {
      // Application-level overlap check (backed by PostgreSQL GiST exclusion constraint)
      const overlapping = await tx.lease.findFirst({
        where: {
          unitId: lease.unitId,
          status: LeaseStatus.ACTIVE,
          id: { not: lease.id },
          startDate: { lte: lease.endDate },
          endDate: { gte: lease.startDate },
        },
      });
      if (overlapping) {
        throw new AppError(409, 'OVERLAPPING_ACTIVE_LEASE', 'This unit already has an active lease overlapping these dates.');
      }

      const nextLease = await tx.lease.update({
        where: { id: lease.id },
        data: { status: LeaseStatus.ACTIVE, activatedAt: new Date() },
      });

      await tx.unit.update({
        where: { id: lease.unitId },
        data: { status: UnitStatus.OCCUPIED },
      });

      // Generate rent schedules idempotently
      const schedules = buildMonthlySchedules(
        lease.id,
        lease.startDate,
        lease.endDate,
        lease.monthlyRentCents,
        lease.dueDayOfMonth
      );
      await tx.rentSchedule.createMany({ data: schedules, skipDuplicates: true });

      // Create deposit ledger
      await tx.deposit.upsert({
        where: { leaseId: lease.id },
        update: {},
        create: {
          leaseId: lease.id,
          amountHeldCents: lease.securityDepositCents,
          status: DepositStatus.HELD,
        },
      });

      // Promote prospective tenant to active tenant
      await tx.user.updateMany({
        where: { id: lease.tenantId, role: DbUserRole.PROSPECTIVE_TENANT },
        data: { role: DbUserRole.ACTIVE_TENANT },
      });

      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: 'LEASE_ACTIVATED',
          entityType: 'Lease',
          entityId: lease.id,
          correlationId: res.locals.requestId,
          metadata: { schedulesCreated: schedules.length },
        },
      });

      return nextLease;
    });

    await dispatchNotification({
      userId: lease.tenantId,
      title: 'Lease Activated',
      body: 'Your lease is now active and your rent schedule has been generated.',
      channel: 'EMAIL_SANDBOX',
    });

    return sendSuccess(res, activated);
  } catch (err) {
    return next(err);
  }
});

leasesRouter.post('/:id/renew', requirePermission('lease:renew'), validateBody(renewLeaseSchema), async (req, res, next) => {
  try {
    const lease = await assertLeaseAccess(req.user!, String(req.params.id));
    if (lease.status !== LeaseStatus.ACTIVE) {
      throw new AppError(409, 'INVALID_LEASE_STATE', 'Only ACTIVE leases can be renewed.');
    }

    const newStart = new Date(lease.endDate.getTime() + 24 * 60 * 60 * 1000);
    const newEnd = new Date(req.body.newEndDate);
    if (newEnd <= newStart) {
      throw new AppError(400, 'INVALID_DATE_RANGE', 'Renewal end date must be after current lease end date.');
    }

    const renewed = await prisma.$transaction(async (tx) => {
      const created = await tx.lease.create({
        data: {
          unitId: lease.unitId,
          tenantId: lease.tenantId,
          startDate: newStart,
          endDate: newEnd,
          monthlyRentCents: req.body.newMonthlyRentCents,
          securityDepositCents: lease.securityDepositCents,
          dueDayOfMonth: lease.dueDayOfMonth,
          status: LeaseStatus.ACTIVE,
          renewedFromLeaseId: lease.id,
          signedByTenantAt: new Date(),
          signedByOwnerAt: new Date(),
          activatedAt: new Date(),
        },
      });
      await tx.lease.update({ where: { id: lease.id }, data: { status: LeaseStatus.RENEWED } });
      const schedules = buildMonthlySchedules(created.id, newStart, newEnd, created.monthlyRentCents, created.dueDayOfMonth);
      await tx.rentSchedule.createMany({ data: schedules, skipDuplicates: true });
      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: 'LEASE_RENEWED',
          entityType: 'Lease',
          entityId: created.id,
          correlationId: res.locals.requestId,
          metadata: { previousLeaseId: lease.id },
        },
      });
      return created;
    });

    return sendSuccess(res, renewed, 201);
  } catch (err) {
    return next(err);
  }
});

leasesRouter.post('/:id/terminate', requirePermission('lease:terminate'), async (req, res, next) => {
  try {
    const lease = await assertLeaseAccess(req.user!, String(req.params.id));
    await assertPropertyOwnerOrAdmin(req.user!, lease.unit.propertyId);

    const terminated = await prisma.$transaction(async (tx) => {
      const nextLease = await tx.lease.update({
        where: { id: lease.id },
        data: {
          status: LeaseStatus.TERMINATED,
          terminatedAt: new Date(),
          terminationReason: req.body.reason ?? 'Terminated by owner/admin',
        },
      });
      await tx.unit.update({
        where: { id: lease.unitId },
        data: { status: UnitStatus.AVAILABLE },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: 'LEASE_TERMINATED',
          entityType: 'Lease',
          entityId: lease.id,
          correlationId: res.locals.requestId,
        },
      });
      return nextLease;
    });

    return sendSuccess(res, terminated);
  } catch (err) {
    return next(err);
  }
});
