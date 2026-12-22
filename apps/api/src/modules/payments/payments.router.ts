import { Router } from 'express';
import { prisma, PaymentStatus, RentScheduleStatus } from '@propertysphere/database';
import {
  calculateDepositSettlementCents,
  createPaymentSchema,
  settleDepositSchema,
  UserRole,
} from '@propertysphere/shared';
import { processSandboxPayment } from '../../integrations/payment.js';
import { AppError, sendSuccess } from '../../lib/errors.js';
import { authenticate, requirePermission } from '../../middleware/auth.js';
import { assertLeaseAccess, assertPropertyOwnerOrAdmin } from '../../middleware/ownership.js';
import { validateBody } from '../../middleware/validate.js';

export const paymentsRouter = Router();
paymentsRouter.use(authenticate);

paymentsRouter.get('/rent-schedules', async (req, res, next) => {
  try {
    const role = req.user!.role;
    const where: Record<string, unknown> = {};
    if (role === UserRole.ACTIVE_TENANT || role === UserRole.PROSPECTIVE_TENANT) {
      where.lease = { tenantId: req.user!.id };
    } else if (role === UserRole.OWNER) {
      where.lease = { unit: { property: { owners: { some: { ownerId: req.user!.id } } } } };
    } else if (role !== UserRole.ADMIN) {
      throw new AppError(403, 'FORBIDDEN_ROLE', 'Not authorized to view rent schedules.');
    }

    const schedules = await prisma.rentSchedule.findMany({
      where,
      include: { lease: { include: { unit: { include: { property: true } } } } },
      orderBy: { dueDate: 'asc' },
    });
    return sendSuccess(res, schedules);
  } catch (err) {
    return next(err);
  }
});

paymentsRouter.get('/payments', async (req, res, next) => {
  try {
    const role = req.user!.role;
    const where: Record<string, unknown> = {};
    if (role === UserRole.ACTIVE_TENANT || role === UserRole.PROSPECTIVE_TENANT) {
      where.payerId = req.user!.id;
    } else if (role === UserRole.OWNER) {
      where.lease = { unit: { property: { owners: { some: { ownerId: req.user!.id } } } } };
    } else if (role !== UserRole.ADMIN) {
      throw new AppError(403, 'FORBIDDEN_ROLE', 'Not authorized to view payments.');
    }

    const payments = await prisma.payment.findMany({
      where,
      include: { lease: { include: { unit: { include: { property: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, payments);
  } catch (err) {
    return next(err);
  }
});

paymentsRouter.post('/payments', requirePermission('payment:create'), validateBody(createPaymentSchema), async (req, res, next) => {
  try {
    const { leaseId, rentScheduleId, amountCents, paymentMethod, idempotencyKey } = req.body;

    // Idempotency check
    const existing = await prisma.payment.findUnique({ where: { idempotencyKey } });
    if (existing) {
      return sendSuccess(res, { payment: existing, idempotentReplay: true });
    }

    const lease = await assertLeaseAccess(req.user!, leaseId);
    if (lease.tenantId !== req.user!.id && req.user!.role !== UserRole.ADMIN) {
      throw new AppError(403, 'FORBIDDEN_PAYMENT', 'Only the lease tenant or admin can submit rent payments.');
    }

    const sandboxResult = await processSandboxPayment({ amountCents, paymentMethod, idempotencyKey });

    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          leaseId,
          rentScheduleId,
          payerId: req.user!.id,
          amountCents,
          paymentMethod,
          status: sandboxResult.status === 'SUCCEEDED' ? PaymentStatus.SUCCEEDED : PaymentStatus.FAILED,
          idempotencyKey,
          providerReference: sandboxResult.providerReference,
          paidAt: sandboxResult.status === 'SUCCEEDED' ? new Date() : null,
        },
      });

      if (sandboxResult.status === 'SUCCEEDED' && rentScheduleId) {
        const schedule = await tx.rentSchedule.findUnique({ where: { id: rentScheduleId } });
        if (schedule && schedule.leaseId === leaseId) {
          const newPaid = schedule.amountPaidCents + amountCents;
          const newStatus = newPaid >= schedule.amountDueCents ? RentScheduleStatus.PAID : RentScheduleStatus.PARTIAL;
          await tx.rentSchedule.update({
            where: { id: schedule.id },
            data: { amountPaidCents: newPaid, status: newStatus },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: sandboxResult.status === 'SUCCEEDED' ? 'PAYMENT_SUCCEEDED' : 'PAYMENT_FAILED',
          entityType: 'Payment',
          entityId: created.id,
          correlationId: res.locals.requestId,
          metadata: { amountCents, idempotencyKey },
        },
      });

      return created;
    });

    return sendSuccess(res, { payment, sandboxNotice: sandboxResult.notice }, sandboxResult.status === 'SUCCEEDED' ? 201 : 402);
  } catch (err) {
    return next(err);
  }
});

paymentsRouter.get('/deposits', async (req, res, next) => {
  try {
    const role = req.user!.role;
    const where: Record<string, unknown> = {};
    if (role === UserRole.ACTIVE_TENANT || role === UserRole.PROSPECTIVE_TENANT) {
      where.lease = { tenantId: req.user!.id };
    } else if (role === UserRole.OWNER) {
      where.lease = { unit: { property: { owners: { some: { ownerId: req.user!.id } } } } };
    } else if (role !== UserRole.ADMIN) {
      throw new AppError(403, 'FORBIDDEN_ROLE', 'Not authorized to view deposits.');
    }

    const deposits = await prisma.deposit.findMany({
      where,
      include: { lease: { include: { unit: { include: { property: true } }, tenant: { select: { id: true, fullName: true } } } } },
    });
    return sendSuccess(res, deposits);
  } catch (err) {
    return next(err);
  }
});

paymentsRouter.post('/deposits/:leaseId/settle', requirePermission('deposit:manage'), validateBody(settleDepositSchema), async (req, res, next) => {
  try {
    const lease = await assertLeaseAccess(req.user!, String(req.params.leaseId));
    await assertPropertyOwnerOrAdmin(req.user!, lease.unit.propertyId);

    const deposit = await prisma.deposit.findUnique({ where: { leaseId: lease.id } });
    if (!deposit) throw new AppError(404, 'DEPOSIT_NOT_FOUND', 'Deposit ledger not found.');

    const settlement = calculateDepositSettlementCents(deposit.amountHeldCents, req.body.deductionsCents);

    const updated = await prisma.$transaction(async (tx) => {
      const nextDep = await tx.deposit.update({
        where: { id: deposit.id },
        data: {
          deductionsCents: settlement.deductionCents,
          refundedCents: settlement.refundCents,
          deductionReason: req.body.deductionReason,
          status: req.body.status,
          settledAt: new Date(),
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: 'DEPOSIT_SETTLED',
          entityType: 'Deposit',
          entityId: deposit.id,
          correlationId: res.locals.requestId,
          metadata: settlement,
        },
      });
      return nextDep;
    });

    return sendSuccess(res, { deposit: updated, settlement });
  } catch (err) {
    return next(err);
  }
});
