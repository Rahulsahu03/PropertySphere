import { prisma } from '@propertysphere/database';
import { UserRole } from '@propertysphere/shared';
import { AppError } from '../lib/errors.js';
import type { AuthUser } from './auth.js';

/**
 * Resource-level authorization helpers (Assessment 04).
 * Prevents IDOR, privilege escalation, and cross-owner data exposure.
 */

export async function assertPropertyOwnerOrAdmin(user: AuthUser, propertyId: string): Promise<void> {
  if (user.role === UserRole.ADMIN) return;

  if (user.role === UserRole.OWNER) {
    const ownership = await prisma.propertyOwnership.findUnique({
      where: { propertyId_ownerId: { propertyId, ownerId: user.id } },
    });
    if (ownership) return;
  }

  throw new AppError(403, 'FORBIDDEN_PROPERTY_ACCESS', 'You do not own this property.');
}

export async function assertPropertyStakeholder(user: AuthUser, propertyId: string): Promise<void> {
  if (user.role === UserRole.ADMIN) return;

  if (user.role === UserRole.OWNER) {
    const ownership = await prisma.propertyOwnership.findUnique({
      where: { propertyId_ownerId: { propertyId, ownerId: user.id } },
    });
    if (ownership) return;
  }

  if (user.role === UserRole.BROKER) {
    const assignment = await prisma.brokerAssignment.findUnique({
      where: { propertyId_brokerId: { propertyId, brokerId: user.id } },
    });
    if (assignment?.isActive) return;
  }

  if (user.role === UserRole.FACILITY_MANAGER) {
    const assignment = await prisma.facilityAssignment.findUnique({
      where: { propertyId_facilityManagerId: { propertyId, facilityManagerId: user.id } },
    });
    if (assignment?.isActive) return;
  }

  throw new AppError(403, 'FORBIDDEN_PROPERTY_ACCESS', 'You are not authorized to access this property.');
}

export async function assertLeaseAccess(user: AuthUser, leaseId: string) {
  const lease = await prisma.lease.findUnique({
    where: { id: leaseId },
    include: {
      unit: {
        include: {
          property: {
            include: { owners: true },
          },
        },
      },
    },
  });

  if (!lease) {
    throw new AppError(404, 'LEASE_NOT_FOUND', 'Lease not found.');
  }

  if (user.role === UserRole.ADMIN) return lease;
  if (lease.tenantId === user.id) return lease;

  const isOwner = lease.unit.property.owners.some((o) => o.ownerId === user.id);
  if (user.role === UserRole.OWNER && isOwner) return lease;

  throw new AppError(403, 'FORBIDDEN_LEASE_ACCESS', 'You are not authorized to access this lease.');
}

export async function assertDocumentAccess(user: AuthUser, documentId: string) {
  const doc = await prisma.document.findUnique({
    where: { id: documentId },
    include: {
      property: { include: { owners: true, facilityAssignments: true } },
      lease: true,
      application: true,
    },
  });

  if (!doc) {
    throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Document not found.');
  }

  if (user.role === UserRole.ADMIN) return doc;
  if (doc.uploadedById === user.id) return doc;
  if (doc.lease?.tenantId === user.id) return doc;
  if (doc.application?.applicantId === user.id) return doc;

  if (doc.property) {
    const isOwner = doc.property.owners.some((o) => o.ownerId === user.id);
    if (user.role === UserRole.OWNER && isOwner) return doc;

    const isFm = doc.property.facilityAssignments.some((f) => f.facilityManagerId === user.id && f.isActive);
    if (user.role === UserRole.FACILITY_MANAGER && isFm) return doc;
  }

  throw new AppError(403, 'FORBIDDEN_DOCUMENT_ACCESS', 'You are not authorized to access this private document.');
}
