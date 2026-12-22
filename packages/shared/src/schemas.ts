import { z } from 'zod';
import {
  ApplicationStatus,
  DepositStatus,
  DocumentType,
  InquiryStatus,
  ListingStatus,
  MaintenancePriority,
  MaintenanceStatus,
  PropertyType,
  UnitStatus,
  VisitStatus,
} from './enums.js';
import { UserRole } from './roles.js';

export const registerSchema = z.object({
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
  fullName: z.string().min(2).max(120),
  phone: z.string().min(6).max(30).optional(),
  role: z
    .enum([UserRole.PROSPECTIVE_TENANT, UserRole.OWNER, UserRole.BROKER])
    .default(UserRole.PROSPECTIVE_TENANT),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const createPropertySchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().min(10).max(4000),
  propertyType: z.nativeEnum(PropertyType),
  addressLine1: z.string().min(3).max(200),
  city: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
  postalCode: z.string().min(3).max(20),
  country: z.string().min(2).max(80).default('USA'),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  amenities: z.array(z.string().max(60)).max(30).default([]),
  imageUrls: z.array(z.string().url()).max(15).default([]),
  estimatedValueCents: z.number().int().positive().optional(),
});

export const createUnitSchema = z.object({
  propertyId: z.string().uuid(),
  unitNumber: z.string().min(1).max(40),
  floor: z.number().int().min(-5).max(200).default(1),
  bedrooms: z.number().int().min(0).max(20),
  bathrooms: z.number().min(0.5).max(20),
  areaSqFt: z.number().int().min(100).max(50000),
  monthlyRentCents: z.number().int().positive(),
  securityDepositCents: z.number().int().nonnegative(),
  status: z.nativeEnum(UnitStatus).default(UnitStatus.AVAILABLE),
});

export const createListingSchema = z.object({
  unitId: z.string().uuid(),
  title: z.string().min(5).max(180),
  summary: z.string().min(10).max(2000),
  askingRentCents: z.number().int().positive(),
  availableFrom: z.string().datetime(),
  status: z.nativeEnum(ListingStatus).default(ListingStatus.PUBLISHED),
  featured: z.boolean().default(false),
});

export const createInquirySchema = z.object({
  listingId: z.string().uuid(),
  message: z.string().min(5).max(2000),
});

export const respondInquirySchema = z.object({
  response: z.string().min(2).max(2000),
  status: z.nativeEnum(InquiryStatus).default(InquiryStatus.RESPONDED),
});

export const createVisitSchema = z.object({
  listingId: z.string().uuid(),
  scheduledAt: z.string().datetime(),
  notes: z.string().max(1000).optional(),
});

export const updateVisitSchema = z.object({
  status: z.nativeEnum(VisitStatus),
  notes: z.string().max(1000).optional(),
});

export const createApplicationSchema = z.object({
  listingId: z.string().uuid(),
  desiredMoveInDate: z.string().datetime(),
  leaseTermMonths: z.number().int().min(1).max(60).default(12),
  monthlyIncomeCents: z.number().int().positive(),
  employmentInfo: z.string().min(3).max(500),
  occupantsCount: z.number().int().min(1).max(20).default(1),
  notes: z.string().max(2000).optional(),
});

export const reviewApplicationSchema = z.object({
  status: z.enum([ApplicationStatus.UNDER_REVIEW, ApplicationStatus.APPROVED, ApplicationStatus.REJECTED]),
  decisionReason: z.string().max(1000).optional(),
});

export const createLeaseSchema = z.object({
  applicationId: z.string().uuid(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  monthlyRentCents: z.number().int().positive(),
  securityDepositCents: z.number().int().nonnegative(),
  dueDayOfMonth: z.number().int().min(1).max(28).default(1),
});

export const renewLeaseSchema = z.object({
  newEndDate: z.string().datetime(),
  newMonthlyRentCents: z.number().int().positive(),
});

export const createPaymentSchema = z.object({
  leaseId: z.string().uuid(),
  rentScheduleId: z.string().uuid().optional(),
  amountCents: z.number().int().positive(),
  paymentMethod: z.enum(['SANDBOX_CARD', 'SANDBOX_ACH', 'BANK_TRANSFER']).default('SANDBOX_CARD'),
  idempotencyKey: z.string().min(8).max(128),
});

export const settleDepositSchema = z.object({
  deductionsCents: z.number().int().nonnegative(),
  deductionReason: z.string().max(1000).optional(),
  status: z.nativeEnum(DepositStatus),
});

export const createMaintenanceSchema = z.object({
  propertyId: z.string().uuid(),
  unitId: z.string().uuid().optional(),
  title: z.string().min(3).max(160),
  description: z.string().min(5).max(3000),
  category: z.string().min(2).max(60),
  priority: z.nativeEnum(MaintenancePriority).default(MaintenancePriority.MEDIUM),
});

export const updateMaintenanceSchema = z.object({
  status: z.nativeEnum(MaintenanceStatus).optional(),
  assignedToId: z.string().uuid().optional(),
  estimatedCostCents: z.number().int().nonnegative().optional(),
  actualCostCents: z.number().int().nonnegative().optional(),
  resolutionNotes: z.string().max(2000).optional(),
});

export const uploadDocumentMetaSchema = z.object({
  documentType: z.nativeEnum(DocumentType),
  propertyId: z.string().uuid().optional(),
  leaseId: z.string().uuid().optional(),
  applicationId: z.string().uuid().optional(),
  maintenanceTicketId: z.string().uuid().optional(),
  fileName: z.string().min(1).max(255),
  mimeType: z.enum(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']),
  sizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
