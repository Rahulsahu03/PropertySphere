'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { KpiCard, LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { apiFetch, formatMoney } from '@/lib/api';

export default function TenantDashboardPage() {
  return (
    <RoleGuard allowedRoles={['PROSPECTIVE_TENANT', 'ACTIVE_TENANT', 'ADMIN']}>
      <TenantDashboardContent />
    </RoleGuard>
  );
}

function TenantDashboardContent() {
  const { data: leases, isLoading: l1 } = useQuery({
    queryKey: ['tenant-leases'],
    queryFn: () => apiFetch<Array<{ id: string; status: string; monthlyRentCents: number; unit: { unitNumber: string; property: { title: string } } }>>('/leases'),
  });
  const { data: apps, isLoading: l2 } = useQuery({
    queryKey: ['tenant-apps'],
    queryFn: () => apiFetch<Array<{ id: string; status: string; listing: { title: string } }>>('/applications'),
  });
  const { data: schedules, isLoading: l3 } = useQuery({
    queryKey: ['tenant-schedules'],
    queryFn: () => apiFetch<Array<{ id: string; dueDate: string; amountDueCents: number; amountPaidCents: number; status: string }>>('/rent-schedules'),
  });

  if (l1 || l2 || l3) return <LoadingState label="Loading tenant portal..." />;

  const activeLease = (leases ?? []).find((l) => l.status === 'ACTIVE');
  const dueAmount = (schedules ?? [])
    .filter((s) => s.status === 'DUE' || s.status === 'OVERDUE')
    .reduce((acc, s) => acc + Math.max(0, s.amountDueCents - s.amountPaidCents), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Tenant Portal</h1>
          <p className="text-sm text-slate-600">Track applications, active lease details, rent payments, and maintenance requests.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/search" className="btn-outline">Browse Listings</Link>
          <Link href="/payments" className="btn-primary">Pay Rent</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          title="Active Lease"
          value={activeLease ? `${activeLease.unit.property.title} #${activeLease.unit.unitNumber}` : 'None'}
          subtitle={activeLease ? `${formatMoney(activeLease.monthlyRentCents)}/mo` : 'Apply for a listing'}
        />
        <KpiCard title="Current Balance Due" value={formatMoney(dueAmount)} />
        <KpiCard title="My Applications" value={(apps ?? []).length} />
      </div>

      <div className="card space-y-3">
        <h2 className="font-bold text-navy-800">Recent Applications</h2>
        {(apps ?? []).length === 0 ? (
          <p className="text-sm text-slate-500">No rental applications submitted yet.</p>
        ) : (
          <div className="space-y-2">
            {(apps ?? []).map((a) => (
              <div key={a.id} className="flex items-center justify-between border-b border-slate-100 pb-2 text-sm">
                <span className="font-medium text-navy-800">{a.listing.title}</span>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
