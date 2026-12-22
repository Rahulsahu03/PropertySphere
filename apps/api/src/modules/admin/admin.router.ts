import { Router } from 'express';
import { prisma, UnitStatus, MaintenanceStatus } from '@propertysphere/database';
import { UserRole } from '@propertysphere/shared';
import { callAnalyticsService } from '../../integrations/analyticsClient.js';
import { AppError, sendSuccess } from '../../lib/errors.js';
import { authenticate, requirePermission } from '../../middleware/auth.js';

export const adminRouter = Router();
adminRouter.use(authenticate);

adminRouter.get('/notifications', async (req, res, next) => {
  try {
    const items = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
});

adminRouter.patch('/notifications/:id/read', async (req, res, next) => {
  try {
    const updated = await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user!.id },
      data: { isRead: true, readAt: new Date() },
    });
    return sendSuccess(res, { updated: updated.count });
  } catch (err) {
    return next(err);
  }
});

adminRouter.get('/admin/users', requirePermission('admin:users'), async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, fullName: true, role: true, isActive: true, phone: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, users);
  } catch (err) {
    return next(err);
  }
});

adminRouter.patch('/admin/users/:id/role', requirePermission('admin:users'), async (req, res, next) => {
  try {
    const role = req.body.role as UserRole;
    if (!Object.values(UserRole).includes(role)) {
      throw new AppError(400, 'INVALID_ROLE', 'Invalid user role.');
    }
    const updated = await prisma.user.update({
      where: { id: String(req.params.id) },
      data: { role, isActive: req.body.isActive ?? true },
      select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });
    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'USER_ROLE_UPDATED',
        entityType: 'User',
        entityId: updated.id,
        metadata: { newRole: role },
      },
    });
    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
});

adminRouter.get('/admin/audit-logs', requirePermission('admin:audit'), async (req, res, next) => {
  try {
    const limit = Math.min(100, Number(req.query.limit ?? 50));
    const logs = await prisma.auditLog.findMany({
      include: { actor: { select: { id: true, email: true, fullName: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return sendSuccess(res, logs);
  } catch (err) {
    return next(err);
  }
});

adminRouter.get('/analytics/portfolio', requirePermission('analytics:read'), async (req, res, next) => {
  try {
    const isOwner = req.user!.role === UserRole.OWNER;
    const propWhere = isOwner ? { owners: { some: { ownerId: req.user!.id } } } : {};

    const [properties, units, schedules, tickets] = await Promise.all([
      prisma.property.findMany({ where: propWhere }),
      prisma.unit.findMany({ where: isOwner ? { property: propWhere } : {} }),
      prisma.rentSchedule.findMany({
        where: isOwner ? { lease: { unit: { property: propWhere } } } : {},
      }),
      prisma.maintenanceTicket.findMany({
        where: isOwner ? { property: propWhere } : {},
      }),
    ]);

    const totalUnits = units.length;
    const occupiedUnits = units.filter((u) => u.status === UnitStatus.OCCUPIED).length;
    const annualRentCents = units
      .filter((u) => u.status === UnitStatus.OCCUPIED)
      .reduce((acc, u) => acc + u.monthlyRentCents * 12, 0);
    const propertyValueCents = properties.reduce((acc, p) => acc + (p.estimatedValueCents ?? 0), 0);
    const arrearsCents = schedules
      .filter((s) => s.status === 'OVERDUE' || s.status === 'DUE')
      .reduce((acc, s) => acc + Math.max(0, s.amountDueCents - s.amountPaidCents), 0);
    const maintenanceCostCents = tickets.reduce(
      (acc, t) => acc + (t.actualCostCents ?? t.estimatedCostCents ?? 0),
      0
    );

    const upstream = await callAnalyticsService<Record<string, unknown>>('/api/v1/analytics/portfolio', {
      total_units: totalUnits,
      occupied_units: occupiedUnits,
      annual_rent_cents: annualRentCents,
      property_value_cents: propertyValueCents,
      arrears_cents: arrearsCents,
      maintenance_cost_cents: maintenanceCostCents,
      open_tickets: tickets.filter((t) => t.status !== MaintenanceStatus.CLOSED && t.status !== MaintenanceStatus.RESOLVED).length,
    });

    if (upstream.ok && upstream.data) {
      return sendSuccess(res, { ...upstream.data, source: 'fastapi-analytics' });
    }

    const occupancyRate = totalUnits > 0 ? Number(((occupiedUnits / totalUnits) * 100).toFixed(2)) : 0;
    const grossRentalYield = propertyValueCents > 0 ? Number(((annualRentCents / propertyValueCents) * 100).toFixed(2)) : 0;

    return sendSuccess(res, {
      total_units: totalUnits,
      occupied_units: occupiedUnits,
      occupancy_rate_pct: occupancyRate,
      gross_rental_yield_pct: grossRentalYield,
      arrears_cents: arrearsCents,
      maintenance_cost_cents: maintenanceCostCents,
      estimated_valuation_cents: propertyValueCents,
      valuation_disclaimer: 'Educational estimate only; not a certified appraisal.',
      source: 'node-fallback',
    });
  } catch (err) {
    return next(err);
  }
});
