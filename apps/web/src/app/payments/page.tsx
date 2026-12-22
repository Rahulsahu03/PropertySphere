'use client';

import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { useAuth, useToast } from '@/components/Providers';
import { apiFetch, formatMoney } from '@/lib/api';

interface ScheduleItem {
  id: string;
  leaseId: string;
  dueDate: string;
  amountDueCents: number;
  amountPaidCents: number;
  status: string;
  lease: { unit: { unitNumber: string; property: { title: string } } };
}

interface PaymentItem {
  id: string;
  amountCents: number;
  paymentMethod: string;
  status: string;
  providerReference?: string;
  paidAt?: string;
}

export default function PaymentsPage() {
  return (
    <RoleGuard allowedRoles={['OWNER', 'ACTIVE_TENANT', 'ADMIN']}>
      <PaymentsContent />
    </RoleGuard>
  );
}

function PaymentsContent() {
  const { user } = useAuth();
  const { notify } = useToast();
  const qc = useQueryClient();

  const { data: schedules, isLoading: l1 } = useQuery({
    queryKey: ['rent-schedules'],
    queryFn: () => apiFetch<ScheduleItem[]>('/rent-schedules'),
  });
  const { data: payments, isLoading: l2 } = useQuery({
    queryKey: ['payments'],
    queryFn: () => apiFetch<PaymentItem[]>('/payments'),
  });

  const handlePay = async (s: ScheduleItem) => {
    try {
      const remaining = Math.max(0, s.amountDueCents - s.amountPaidCents);
      await apiFetch('/payments', {
        method: 'POST',
        body: JSON.stringify({
          leaseId: s.leaseId,
          rentScheduleId: s.id,
          amountCents: remaining,
          paymentMethod: 'SANDBOX_CARD',
          idempotencyKey: `ui-pay-${s.id}-${Date.now()}`,
        }),
      });
      await qc.invalidateQueries({ queryKey: ['rent-schedules'] });
      await qc.invalidateQueries({ queryKey: ['payments'] });
      notify('Sandbox rent payment succeeded!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Payment failed', 'error');
    }
  };

  if (l1 || l2) return <LoadingState label="Loading rent schedules & payments..." />;

  const canPay = user && (user.role === 'ACTIVE_TENANT' || user.role === 'ADMIN');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">Rent Schedules & Payment History</h1>
        <p className="text-sm text-slate-600">All payments use the educational sandbox adapter with idempotency keys.</p>
      </div>

      <div className="card overflow-x-auto space-y-3">
        <h2 className="font-bold text-navy-800">Rent Schedule</h2>
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2 pr-4">Unit</th>
              <th className="py-2 pr-4">Due Date</th>
              <th className="py-2 pr-4">Due</th>
              <th className="py-2 pr-4">Paid</th>
              <th className="py-2 pr-4">Status</th>
              {canPay && <th className="py-2">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(schedules ?? []).map((s) => (
              <tr key={s.id}>
                <td className="py-2.5 pr-4 font-medium text-navy-800">{s.lease.unit.property.title} #{s.lease.unit.unitNumber}</td>
                <td className="py-2.5 pr-4">{new Date(s.dueDate).toLocaleDateString()}</td>
                <td className="py-2.5 pr-4">{formatMoney(s.amountDueCents)}</td>
                <td className="py-2.5 pr-4">{formatMoney(s.amountPaidCents)}</td>
                <td className="py-2.5 pr-4"><StatusBadge status={s.status} /></td>
                {canPay && (
                  <td className="py-2.5">
                    {s.status !== 'PAID' && (
                      <button onClick={() => handlePay(s)} className="btn-primary text-xs py-1 px-3">
                        Pay Sandbox
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card overflow-x-auto space-y-3">
        <h2 className="font-bold text-navy-800">Payment History</h2>
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2 pr-4">Amount</th>
              <th className="py-2 pr-4">Method</th>
              <th className="py-2 pr-4">Reference</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(payments ?? []).map((p) => (
              <tr key={p.id}>
                <td className="py-2.5 pr-4 font-semibold text-navy-800">{formatMoney(p.amountCents)}</td>
                <td className="py-2.5 pr-4">{p.paymentMethod}</td>
                <td className="py-2.5 pr-4 font-mono text-xs">{p.providerReference ?? '-'}</td>
                <td className="py-2.5 pr-4"><StatusBadge status={p.status} /></td>
                <td className="py-2.5 text-slate-500">{p.paidAt ? new Date(p.paidAt).toLocaleDateString() : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
