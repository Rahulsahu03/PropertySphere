export const PropertyType = {
  APARTMENT: 'APARTMENT',
  HOUSE: 'HOUSE',
  CONDO: 'CONDO',
  TOWNHOUSE: 'TOWNHOUSE',
  COMMERCIAL: 'COMMERCIAL',
} as const;
export type PropertyType = (typeof PropertyType)[keyof typeof PropertyType];

export const UnitStatus = {
  AVAILABLE: 'AVAILABLE',
  RESERVED: 'RESERVED',
  OCCUPIED: 'OCCUPIED',
  MAINTENANCE: 'MAINTENANCE',
} as const;
export type UnitStatus = (typeof UnitStatus)[keyof typeof UnitStatus];

export const ListingStatus = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  PAUSED: 'PAUSED',
  CLOSED: 'CLOSED',
} as const;
export type ListingStatus = (typeof ListingStatus)[keyof typeof ListingStatus];

export const InquiryStatus = {
  OPEN: 'OPEN',
  RESPONDED: 'RESPONDED',
  CLOSED: 'CLOSED',
} as const;
export type InquiryStatus = (typeof InquiryStatus)[keyof typeof InquiryStatus];

export const VisitStatus = {
  REQUESTED: 'REQUESTED',
  CONFIRMED: 'CONFIRMED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type VisitStatus = (typeof VisitStatus)[keyof typeof VisitStatus];

export const ApplicationStatus = {
  SUBMITTED: 'SUBMITTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  WITHDRAWN: 'WITHDRAWN',
} as const;
export type ApplicationStatus = (typeof ApplicationStatus)[keyof typeof ApplicationStatus];

export const LeaseStatus = {
  DRAFT: 'DRAFT',
  PENDING_SIGNATURE: 'PENDING_SIGNATURE',
  ACTIVE: 'ACTIVE',
  RENEWED: 'RENEWED',
  TERMINATED: 'TERMINATED',
  EXPIRED: 'EXPIRED',
} as const;
export type LeaseStatus = (typeof LeaseStatus)[keyof typeof LeaseStatus];

export const RentScheduleStatus = {
  UPCOMING: 'UPCOMING',
  DUE: 'DUE',
  PAID: 'PAID',
  OVERDUE: 'OVERDUE',
  PARTIAL: 'PARTIAL',
} as const;
export type RentScheduleStatus = (typeof RentScheduleStatus)[keyof typeof RentScheduleStatus];

export const PaymentStatus = {
  PENDING: 'PENDING',
  SUCCEEDED: 'SUCCEEDED',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const DepositStatus = {
  HELD: 'HELD',
  PARTIAL_DEDUCTION: 'PARTIAL_DEDUCTION',
  REFUNDED: 'REFUNDED',
  FORFEITED: 'FORFEITED',
} as const;
export type DepositStatus = (typeof DepositStatus)[keyof typeof DepositStatus];

export const MaintenancePriority = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
} as const;
export type MaintenancePriority = (typeof MaintenancePriority)[keyof typeof MaintenancePriority];

export const MaintenanceStatus = {
  OPEN: 'OPEN',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
} as const;
export type MaintenanceStatus = (typeof MaintenanceStatus)[keyof typeof MaintenanceStatus];

export const DocumentType = {
  LEASE_CONTRACT: 'LEASE_CONTRACT',
  ID_PROOF: 'ID_PROOF',
  INCOME_PROOF: 'INCOME_PROOF',
  INSPECTION_REPORT: 'INSPECTION_REPORT',
  MAINTENANCE_PHOTO: 'MAINTENANCE_PHOTO',
  PAYMENT_RECEIPT: 'PAYMENT_RECEIPT',
} as const;
export type DocumentType = (typeof DocumentType)[keyof typeof DocumentType];
