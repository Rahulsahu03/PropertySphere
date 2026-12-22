'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { useAuth, useToast } from '@/components/Providers';
import { apiFetch, formatMoney } from '@/lib/api';

interface DepositItem {
  id: string;
  leaseId: string;
  amountHeldCents: number;
  deductionsCents: number;
  refundedCents: number;
  status: string;
  lease: { unit: { unitNumber: string; property: { title: string } }; tenant: { fullName: string } };
}

export default function DepositsPage() {
  return (
    <RoleGuard allowedRoles={['OWNER', 'ACTIVE_TENANT', 'ADMIN']}>
      <DepositsContent />
    </RoleGuard>
  );
}

function DepositsContent() {
  const { user } = useAuth();
  const { notify } = useToast();
  const qc = useQueryClient();
  const [deductionDollars, setDeductionDollars] = useState<Record<string, string>>({});

  const { data: deposits, isLoading } = useQuery({
    queryKey: ['deposits'],
    queryFn: () => apiFetch<DepositItem[]>('/deposits'),
  });

  const handleSettle = async (d: DepositItem) => {
    try {
      const dedCents = Math.round(Number(deductionDollars[d.id] ?? '0') * 100);
      await apiFetch(`/deposits/${d.leaseId}/settle`, {
        method: 'POST',
        body: JSON.stringify({
          deductionsCents: dedCents,
          deductionReason: dedCents > 0 ? 'Move-out inspection deductions' : 'Full refund',
          status: dedCents > 0 ? 'PARTIAL_DEDUCTION' : 'REFUNDED',
        }),
      });
      await qc.invalidateQueries({ queryKey: ['deposits'] });
      notify('Deposit settled!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Settlement failed', 'error');
    }
  };

  if (isLoading) return <LoadingState label="Loading security deposits..." />;
  const canSettle = user && (user.role === 'OWNER' || user.role === 'ADMIN');

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-800">Security Deposit Management</h1>
      <div className="space-y-4">
        {(deposits ?? []).map((d) => (
          <div key={d.id} className="card flex flex-wrap justify-between items-center gap-4">
            <div>
              <h3 className="font-bold text-navy-800">
                {d.lease.unit.property.title} #{d.lease.unit.unitNumber} — {d.lease.tenant.fullName}
              </h3>
              <p className="text-sm text-slate-600">
                Held: {formatMoney(d.amountHeldCents)} • Deductions: {formatMoney(d.deductionsCents)} • Refunded: {formatMoney(d.refundedCents)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={d.status} />
              {canSettle && d.status === 'HELD' && (
                <>
                  <input
                    type="number"
                    placeholder="Deduction ($)"
                    value={deductionDollars[d.id] ?? ''}
                    onChange={(e) => setDeductionDollars((prev) => ({ ...prev, [d.id]: e.target.value }))}
                    className="input-field w-32 py-1 text-xs"
                  />
                  <button onClick={() => handleSettle(d)} className="btn-primary text-xs py-1.5">Settle</button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
