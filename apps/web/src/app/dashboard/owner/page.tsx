'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { KpiCard, LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { apiFetch, formatMoney } from '@/lib/api';

interface PortfolioAnalytics {
  total_units: number;
  occupied_units: number;
  occupancy_rate_pct: string;
  gross_rental_yield_pct: string;
  arrears_cents: number;
  maintenance_cost_cents: number;
  valuation_disclaimer: string;
}

interface PropertySummary {
  id: string;
  title: string;
  city: string;
  state: string;
  propertyType: string;
  units: Array<{ id: string; unitNumber: string; status: string; monthlyRentCents: number }>;
}

export default function OwnerDashboardPage() {
  return (
    <RoleGuard allowedRoles={['OWNER', 'ADMIN']}>
      <OwnerDashboardContent />
    </RoleGuard>
  );
}

function OwnerDashboardContent() {
  const { data: analytics, isLoading: loadingAnalytics } = useQuery({
    queryKey: ['owner-analytics'],
    queryFn: () => apiFetch<PortfolioAnalytics>('/analytics/portfolio'),
  });
  const { data: properties, isLoading: loadingProps } = useQuery({
    queryKey: ['owner-properties'],
    queryFn: () => apiFetch<PropertySummary[]>('/properties'),
  });

  if (loadingAnalytics || loadingProps) return <LoadingState label="Loading owner portfolio..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Owner Portfolio Dashboard</h1>
          <p className="text-sm text-slate-600">Monitor occupancy, rental yield, arrears, and unit operations.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/manage/properties" className="btn-primary">Manage Properties</Link>
          <Link href="/leases" className="btn-navy">Manage Leases</Link>
        </div>
      </div>

      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard title="Occupancy Rate" value={`${analytics.occupancy_rate_pct}%`} subtitle={`${analytics.occupied_units}/${analytics.total_units} units`} />
          <KpiCard title="Gross Rental Yield" value={`${analytics.gross_rental_yield_pct}%`} subtitle="Educational estimate" />
          <KpiCard title="Rent Arrears / Due" value={formatMoney(analytics.arrears_cents)} />
          <KpiCard title="Maintenance Spend" value={formatMoney(analytics.maintenance_cost_cents)} />
        </div>
      )}

      <div className="card space-y-4">
        <h2 className="text-lg font-bold text-navy-800">Owned Properties</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Property</th>
                <th className="py-2 pr-4">Location</th>
                <th className="py-2 pr-4">Type</th>
                <th className="py-2 pr-4">Units</th>
                <th className="py-2">Status Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(properties ?? []).map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4 font-semibold text-navy-800">{p.title}</td>
                  <td className="py-3 pr-4 text-slate-600">{p.city}, {p.state}</td>
                  <td className="py-3 pr-4">{p.propertyType}</td>
                  <td className="py-3 pr-4">{p.units.length}</td>
                  <td className="py-3 flex flex-wrap gap-1">
                    {p.units.map((u) => (
                      <StatusBadge key={u.id} status={`${u.unitNumber}: ${u.status}`} />
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
