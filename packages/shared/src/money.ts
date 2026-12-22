/**
 * Money utilities using integer minor units (cents) to avoid IEEE-754 floating-point drift.
 */

export function toMinorUnits(majorAmount: number): number {
  if (!Number.isFinite(majorAmount)) {
    throw new Error('Amount must be a finite number');
  }
  return Math.round(majorAmount * 100);
}

export function toMajorUnits(minorUnits: number): number {
  if (!Number.isSafeInteger(minorUnits)) {
    throw new Error('Minor units must be a safe integer');
  }
  return minorUnits / 100;
}

export function formatCurrency(minorUnits: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(minorUnits / 100);
}

export function calculateProratedRentCents(
  monthlyRentCents: number,
  occupiedDays: number,
  daysInMonth: number
): number {
  if (monthlyRentCents < 0 || occupiedDays < 0 || daysInMonth <= 0) {
    throw new Error('Invalid proration inputs');
  }
  if (occupiedDays >= daysInMonth) {
    return monthlyRentCents;
  }
  return Math.round((monthlyRentCents * occupiedDays) / daysInMonth);
}

export function calculateDepositSettlementCents(
  heldCents: number,
  deductionsCents: number
): { refundCents: number; deductionCents: number; remainingOwedCents: number } {
  if (heldCents < 0 || deductionsCents < 0) {
    throw new Error('Deposit and deduction amounts cannot be negative');
  }
  if (deductionsCents <= heldCents) {
    return {
      refundCents: heldCents - deductionsCents,
      deductionCents: deductionsCents,
      remainingOwedCents: 0,
    };
  }
  return {
    refundCents: 0,
    deductionCents: heldCents,
    remainingOwedCents: deductionsCents - heldCents,
  };
}
