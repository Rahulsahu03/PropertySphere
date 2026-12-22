import { Router } from 'express';
import { prisma } from '@propertysphere/database';
import { createPropertySchema, createUnitSchema, UserRole } from '@propertysphere/shared';
import { AppError, sendSuccess } from '../../lib/errors.js';
import { authenticate, requirePermission } from '../../middleware/auth.js';
import { assertPropertyOwnerOrAdmin, assertPropertyStakeholder } from '../../middleware/ownership.js';
import { validateBody } from '../../middleware/validate.js';

export const propertiesRouter = Router();

propertiesRouter.use(authenticate);

propertiesRouter.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 20)));
    const city = typeof req.query.city === 'string' ? req.query.city : undefined;

    const where: Record<string, unknown> = {};
    if (city) where.city = { contains: city, mode: 'insensitive' };

    if (req.user!.role === UserRole.OWNER) {
      where.owners = { some: { ownerId: req.user!.id } };
    } else if (req.user!.role === UserRole.BROKER) {
      where.brokerAssignments = { some: { brokerId: req.user!.id, isActive: true } };
    } else if (req.user!.role === UserRole.FACILITY_MANAGER) {
      where.facilityAssignments = { some: { facilityManagerId: req.user!.id, isActive: true } };
    } else if (req.user!.role !== UserRole.ADMIN) {
      throw new AppError(403, 'FORBIDDEN_ROLE', 'Only owners, brokers, facility managers, and admins can list portfolio properties.');
    }

    const [items, total] = await Promise.all([
      prisma.property.findMany({
        where,
        include: {
          units: true,
          owners: { include: { owner: { select: { id: true, fullName: true, email: true } } } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.property.count({ where }),
    ]);

    return sendSuccess(res, items, 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return next(err);
  }
});

propertiesRouter.post('/', requirePermission('property:create'), validateBody(createPropertySchema), async (req, res, next) => {
  try {
    const property = await prisma.$transaction(async (tx) => {
      const created = await tx.property.create({ data: req.body });
      await tx.propertyOwnership.create({
        data: {
          propertyId: created.id,
          ownerId: req.user!.id,
          ownershipShare: 100,
          isPrimary: true,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: 'PROPERTY_CREATED',
          entityType: 'Property',
          entityId: created.id,
          correlationId: res.locals.requestId,
        },
      });
      return created;
    });

    return sendSuccess(res, property, 201);
  } catch (err) {
    return next(err);
  }
});

propertiesRouter.get('/:id', async (req, res, next) => {
  try {
    await assertPropertyStakeholder(req.user!, String(req.params.id));
    const property = await prisma.property.findUnique({
      where: { id: String(req.params.id) },
      include: {
        units: true,
        owners: { include: { owner: { select: { id: true, fullName: true, email: true } } } },
        brokerAssignments: { include: { broker: { select: { id: true, fullName: true, email: true } } } },
        facilityAssignments: { include: { facilityManager: { select: { id: true, fullName: true, email: true } } } },
      },
    });
    if (!property) throw new AppError(404, 'PROPERTY_NOT_FOUND', 'Property not found.');
    return sendSuccess(res, property);
  } catch (err) {
    return next(err);
  }
});

propertiesRouter.patch('/:id', requirePermission('property:update:own'), async (req, res, next) => {
  try {
    await assertPropertyOwnerOrAdmin(req.user!, String(req.params.id));
    const updated = await prisma.property.update({
      where: { id: String(req.params.id) },
      data: {
        title: req.body.title,
        description: req.body.description,
        amenities: req.body.amenities,
        estimatedValueCents: req.body.estimatedValueCents,
      },
    });
    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
});

propertiesRouter.post('/:id/units', requirePermission('unit:manage:own'), async (req, res, next) => {
  try {
    await assertPropertyOwnerOrAdmin(req.user!, String(req.params.id));
    const parsed = createUnitSchema.safeParse({ ...req.body, propertyId: String(req.params.id) });
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid unit payload.', parsed.error.flatten().fieldErrors);
    }
    const unit = await prisma.unit.create({ data: parsed.data });
    return sendSuccess(res, unit, 201);
  } catch (err) {
    return next(err);
  }
});

propertiesRouter.get('/:id/units', async (req, res, next) => {
  try {
    await assertPropertyStakeholder(req.user!, String(req.params.id));
    const units = await prisma.unit.findMany({
      where: { propertyId: req.params.id },
      orderBy: { unitNumber: 'asc' },
    });
    return sendSuccess(res, units);
  } catch (err) {
    return next(err);
  }
});

propertiesRouter.post('/:id/assign-broker', requirePermission('property:update:own'), async (req, res, next) => {
  try {
    await assertPropertyOwnerOrAdmin(req.user!, String(req.params.id));
    const { brokerId, commissionBps = 500 } = req.body;
    const assignment = await prisma.brokerAssignment.upsert({
      where: { propertyId_brokerId: { propertyId: String(req.params.id), brokerId } },
      update: { isActive: true, commissionBps },
      create: { propertyId: String(req.params.id), brokerId, commissionBps },
    });
    return sendSuccess(res, assignment, 201);
  } catch (err) {
    return next(err);
  }
});

propertiesRouter.post('/:id/assign-facility-manager', requirePermission('property:update:own'), async (req, res, next) => {
  try {
    await assertPropertyOwnerOrAdmin(req.user!, String(req.params.id));
    const { facilityManagerId } = req.body;
    const assignment = await prisma.facilityAssignment.upsert({
      where: { propertyId_facilityManagerId: { propertyId: String(req.params.id), facilityManagerId } },
      update: { isActive: true },
      create: { propertyId: String(req.params.id), facilityManagerId },
    });
    return sendSuccess(res, assignment, 201);
  } catch (err) {
    return next(err);
  }
});
