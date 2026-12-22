import { Router } from 'express';
import { prisma, MaintenanceStatus } from '@propertysphere/database';
import { createMaintenanceSchema, updateMaintenanceSchema, UserRole } from '@propertysphere/shared';
import { AppError, sendSuccess } from '../../lib/errors.js';
import { authenticate, requirePermission } from '../../middleware/auth.js';
import { assertPropertyStakeholder } from '../../middleware/ownership.js';
import { validateBody } from '../../middleware/validate.js';

export const maintenanceRouter = Router();
maintenanceRouter.use(authenticate);

const ALLOWED_TRANSITIONS: Record<MaintenanceStatus, MaintenanceStatus[]> = {
  OPEN: [MaintenanceStatus.ASSIGNED, MaintenanceStatus.IN_PROGRESS, MaintenanceStatus.CLOSED],
  ASSIGNED: [MaintenanceStatus.IN_PROGRESS, MaintenanceStatus.RESOLVED, MaintenanceStatus.CLOSED],
  IN_PROGRESS: [MaintenanceStatus.RESOLVED, MaintenanceStatus.CLOSED],
  RESOLVED: [MaintenanceStatus.CLOSED, MaintenanceStatus.IN_PROGRESS],
  CLOSED: [],
};

maintenanceRouter.get('/', async (req, res, next) => {
  try {
    const role = req.user!.role;
    const where: Record<string, unknown> = {};
    if (role === UserRole.ACTIVE_TENANT) {
      where.reportedById = req.user!.id;
    } else if (role === UserRole.OWNER) {
      where.property = { owners: { some: { ownerId: req.user!.id } } };
    } else if (role === UserRole.FACILITY_MANAGER) {
      where.OR = [
        { assignedToId: req.user!.id },
        { property: { facilityAssignments: { some: { facilityManagerId: req.user!.id, isActive: true } } } },
      ];
    } else if (role !== UserRole.ADMIN) {
      throw new AppError(403, 'FORBIDDEN_ROLE', 'Not authorized to access maintenance tickets.');
    }

    const tickets = await prisma.maintenanceTicket.findMany({
      where,
      include: {
        property: { select: { id: true, title: true, city: true } },
        unit: { select: { id: true, unitNumber: true } },
        reportedBy: { select: { id: true, fullName: true, role: true } },
        assignedTo: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, tickets);
  } catch (err) {
    return next(err);
  }
});

maintenanceRouter.post('/', requirePermission('maintenance:create'), validateBody(createMaintenanceSchema), async (req, res, next) => {
  try {
    const ticket = await prisma.maintenanceTicket.create({
      data: {
        ...req.body,
        reportedById: req.user!.id,
      },
    });
    return sendSuccess(res, ticket, 201);
  } catch (err) {
    return next(err);
  }
});

maintenanceRouter.patch('/:id', requirePermission('maintenance:resolve'), validateBody(updateMaintenanceSchema), async (req, res, next) => {
  try {
    const ticket = await prisma.maintenanceTicket.findUnique({ where: { id: String(req.params.id) } });
    if (!ticket) throw new AppError(404, 'TICKET_NOT_FOUND', 'Maintenance ticket not found.');

    await assertPropertyStakeholder(req.user!, ticket.propertyId);

    if (req.body.status && req.body.status !== ticket.status) {
      const allowed = ALLOWED_TRANSITIONS[ticket.status];
      if (!allowed.includes(req.body.status)) {
        throw new AppError(409, 'INVALID_STATUS_TRANSITION', `Cannot transition ticket from ${ticket.status} to ${req.body.status}.`);
      }
    }

    const updated = await prisma.maintenanceTicket.update({
      where: { id: ticket.id },
      data: {
        ...req.body,
        ...(req.body.status === MaintenanceStatus.RESOLVED ? { resolvedAt: new Date() } : {}),
      },
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
});
