import { Router } from 'express';
import { prisma, ApplicationStatus, UnitStatus } from '@propertysphere/database';
import {
  createApplicationSchema,
  createInquirySchema,
  createVisitSchema,
  respondInquirySchema,
  reviewApplicationSchema,
  updateVisitSchema,
  UserRole,
} from '@propertysphere/shared';
import { dispatchNotification } from '../../integrations/notifications.js';
import { AppError, sendSuccess } from '../../lib/errors.js';
import { authenticate, requirePermission } from '../../middleware/auth.js';
import { assertPropertyStakeholder } from '../../middleware/ownership.js';
import { validateBody } from '../../middleware/validate.js';

export const lifecycleRouter = Router();
lifecycleRouter.use(authenticate);

// --- INQUIRIES ---
lifecycleRouter.get('/inquiries', async (req, res, next) => {
  try {
    const role = req.user!.role;
    const where: Record<string, unknown> = {};
    if (role === UserRole.PROSPECTIVE_TENANT || role === UserRole.ACTIVE_TENANT) {
      where.userId = req.user!.id;
    } else if (role === UserRole.OWNER) {
      where.listing = { unit: { property: { owners: { some: { ownerId: req.user!.id } } } } };
    } else if (role === UserRole.BROKER) {
      where.listing = { unit: { property: { brokerAssignments: { some: { brokerId: req.user!.id, isActive: true } } } } };
    } else if (role !== UserRole.ADMIN) {
      throw new AppError(403, 'FORBIDDEN_ROLE', 'Not authorized to view inquiries.');
    }

    const items = await prisma.inquiry.findMany({
      where,
      include: {
        listing: { include: { unit: { include: { property: true } } } },
        user: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
});

lifecycleRouter.post('/inquiries', requirePermission('inquiry:create'), validateBody(createInquirySchema), async (req, res, next) => {
  try {
    const listing = await prisma.listing.findUnique({ where: { id: req.body.listingId } });
    if (!listing) throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');

    const inquiry = await prisma.inquiry.create({
      data: {
        listingId: req.body.listingId,
        userId: req.user!.id,
        message: req.body.message,
      },
    });
    return sendSuccess(res, inquiry, 201);
  } catch (err) {
    return next(err);
  }
});

lifecycleRouter.patch('/inquiries/:id/respond', requirePermission('inquiry:respond'), validateBody(respondInquirySchema), async (req, res, next) => {
  try {
    const inquiry = await prisma.inquiry.findUnique({
      where: { id: String(req.params.id) },
      include: { listing: { include: { unit: true } } },
    });
    if (!inquiry) throw new AppError(404, 'INQUIRY_NOT_FOUND', 'Inquiry not found.');
    await assertPropertyStakeholder(req.user!, inquiry.listing.unit.propertyId);

    const updated = await prisma.inquiry.update({
      where: { id: inquiry.id },
      data: {
        response: req.body.response,
        status: req.body.status,
        respondedBy: req.user!.id,
      },
    });

    await dispatchNotification({
      userId: inquiry.userId,
      title: 'Inquiry Response Received',
      body: `Your inquiry on ${inquiry.listing.title} received a response.`,
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
});

// --- VISITS ---
lifecycleRouter.get('/visits', async (req, res, next) => {
  try {
    const role = req.user!.role;
    const where: Record<string, unknown> = {};
    if (role === UserRole.PROSPECTIVE_TENANT || role === UserRole.ACTIVE_TENANT) {
      where.userId = req.user!.id;
    } else if (role === UserRole.OWNER) {
      where.listing = { unit: { property: { owners: { some: { ownerId: req.user!.id } } } } };
    } else if (role === UserRole.BROKER) {
      where.listing = { unit: { property: { brokerAssignments: { some: { brokerId: req.user!.id, isActive: true } } } } };
    } else if (role !== UserRole.ADMIN) {
      throw new AppError(403, 'FORBIDDEN_ROLE', 'Not authorized to view site visits.');
    }

    const items = await prisma.visit.findMany({
      where,
      include: {
        listing: { include: { unit: { include: { property: true } } } },
        user: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: { scheduledAt: 'asc' },
    });
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
});

lifecycleRouter.post('/visits', requirePermission('visit:schedule'), validateBody(createVisitSchema), async (req, res, next) => {
  try {
    const listing = await prisma.listing.findUnique({ where: { id: req.body.listingId } });
    if (!listing) throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');

    const visit = await prisma.visit.create({
      data: {
        listingId: req.body.listingId,
        userId: req.user!.id,
        scheduledAt: new Date(req.body.scheduledAt),
        notes: req.body.notes,
      },
    });
    return sendSuccess(res, visit, 201);
  } catch (err) {
    return next(err);
  }
});

lifecycleRouter.patch('/visits/:id', requirePermission('visit:manage'), validateBody(updateVisitSchema), async (req, res, next) => {
  try {
    const visit = await prisma.visit.findUnique({
      where: { id: String(req.params.id) },
      include: { listing: { include: { unit: true } } },
    });
    if (!visit) throw new AppError(404, 'VISIT_NOT_FOUND', 'Visit not found.');
    await assertPropertyStakeholder(req.user!, visit.listing.unit.propertyId);

    const updated = await prisma.visit.update({
      where: { id: visit.id },
      data: { status: req.body.status, notes: req.body.notes ?? visit.notes },
    });
    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
});

// --- APPLICATIONS ---
lifecycleRouter.get('/applications', async (req, res, next) => {
  try {
    const role = req.user!.role;
    const where: Record<string, unknown> = {};
    if (role === UserRole.PROSPECTIVE_TENANT || role === UserRole.ACTIVE_TENANT) {
      where.applicantId = req.user!.id;
    } else if (role === UserRole.OWNER) {
      where.listing = { unit: { property: { owners: { some: { ownerId: req.user!.id } } } } };
    } else if (role === UserRole.BROKER) {
      where.listing = { unit: { property: { brokerAssignments: { some: { brokerId: req.user!.id, isActive: true } } } } };
    } else if (role !== UserRole.ADMIN) {
      throw new AppError(403, 'FORBIDDEN_ROLE', 'Not authorized to view applications.');
    }

    const items = await prisma.application.findMany({
      where,
      include: {
        listing: { include: { unit: { include: { property: true } } } },
        applicant: { select: { id: true, fullName: true, email: true } },
        lease: { select: { id: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
});

lifecycleRouter.post('/applications', requirePermission('application:create'), validateBody(createApplicationSchema), async (req, res, next) => {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: req.body.listingId },
      include: { unit: true },
    });
    if (!listing) throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');
    if (listing.unit.status === UnitStatus.OCCUPIED) {
      throw new AppError(409, 'UNIT_NOT_AVAILABLE', 'This unit is currently occupied.');
    }

    // Prevent duplicate active applications from same user on same listing
    const duplicate = await prisma.application.findFirst({
      where: {
        listingId: req.body.listingId,
        applicantId: req.user!.id,
        status: { in: [ApplicationStatus.SUBMITTED, ApplicationStatus.UNDER_REVIEW, ApplicationStatus.APPROVED] },
      },
    });
    if (duplicate) {
      throw new AppError(409, 'DUPLICATE_APPLICATION', 'You already have an active application for this listing.');
    }

    const appRecord = await prisma.$transaction(async (tx) => {
      const created = await tx.application.create({
        data: {
          listingId: req.body.listingId,
          applicantId: req.user!.id,
          desiredMoveInDate: new Date(req.body.desiredMoveInDate),
          leaseTermMonths: req.body.leaseTermMonths,
          monthlyIncomeCents: req.body.monthlyIncomeCents,
          employmentInfo: req.body.employmentInfo,
          occupantsCount: req.body.occupantsCount,
          notes: req.body.notes,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: 'APPLICATION_SUBMITTED',
          entityType: 'Application',
          entityId: created.id,
          correlationId: res.locals.requestId,
        },
      });
      return created;
    });

    return sendSuccess(res, appRecord, 201);
  } catch (err) {
    return next(err);
  }
});

lifecycleRouter.patch('/applications/:id/review', requirePermission('application:review'), validateBody(reviewApplicationSchema), async (req, res, next) => {
  try {
    const application = await prisma.application.findUnique({
      where: { id: String(req.params.id) },
      include: { listing: { include: { unit: true } } },
    });
    if (!application) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found.');
    await assertPropertyStakeholder(req.user!, application.listing.unit.propertyId);

    if (req.body.status === ApplicationStatus.APPROVED && req.user!.role === UserRole.BROKER) {
      throw new AppError(403, 'FORBIDDEN_APPROVAL', 'Final application approval requires Owner or Admin.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const nextApp = await tx.application.update({
        where: { id: application.id },
        data: {
          status: req.body.status,
          reviewedBy: req.user!.id,
          decisionReason: req.body.decisionReason,
        },
      });
      if (req.body.status === ApplicationStatus.APPROVED) {
        await tx.unit.update({
          where: { id: application.listing.unitId },
          data: { status: UnitStatus.RESERVED },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: `APPLICATION_${req.body.status}`,
          entityType: 'Application',
          entityId: application.id,
          correlationId: res.locals.requestId,
          metadata: { decisionReason: req.body.decisionReason },
        },
      });
      return nextApp;
    });

    await dispatchNotification({
      userId: application.applicantId,
      title: `Application ${req.body.status}`,
      body: `Your application for ${application.listing.title} is now ${req.body.status}.`,
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
});
