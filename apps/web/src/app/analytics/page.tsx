'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { KpiCard, LoadingState, ErrorState } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { apiFetch, formatMoney } from '@/lib/api';

interface AnalyticsData {
  total_units: number;
  occupied_units: number;
  occupancy_rate_pct: string;
  gross_rental_yield_pct: string;
  net_operating_yield_pct?: string;
  arrears_cents: number;
  maintenance_cost_cents: number;
  estimated_valuation_cents: number;
  income_cap_valuation_cents?: number;
  valuation_disclaimer: string;
  source: string;
}

export default function AnalyticsPage() {
  return (
    <RoleGuard allowedRoles={['OWNER', 'BROKER', 'FACILITY_MANAGER', 'ADMIN']}>
      <AnalyticsContent />
    </RoleGuard>
  );
}

function AnalyticsContent() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['portfolio-analytics'],
    queryFn: () => apiFetch<AnalyticsData>('/analytics/portfolio'),
  });

  if (isLoading) return <LoadingState label="Computing portfolio analytics..." />;
  if (error || !data) return <ErrorState message={error instanceof Error ? error.message : 'Analytics unavailable'} />;

  const occNum = Number(data.occupancy_rate_pct);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">Portfolio Analytics</h1>
        <p className="text-sm text-slate-600">Calculated with Python Decimal precision via FastAPI ({data.source}).</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Occupancy Rate" value={`${data.occupancy_rate_pct}%`} subtitle={`${data.occupied_units} of ${data.total_units} units`} />
        <KpiCard title="Gross Rental Yield" value={`${data.gross_rental_yield_pct}%`} />
        <KpiCard title="Rent Arrears / Due" value={formatMoney(data.arrears_cents)} />
        <KpiCard title="Maintenance Cost" value={formatMoney(data.maintenance_cost_cents)} />
      </div>

      <div className="card space-y-4">
        <h2 className="font-bold text-navy-800">Occupancy & Valuation Indicator</h2>
        <div>
          <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
            <span>Portfolio Occupancy</span>
            <span>{data.occupancy_rate_pct}%</span>
          </div>
          <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-teal-600 transition-all" style={{ width: `${Math.min(100, occNum)}%` }} />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="rounded-lg bg-navy-50 p-4">
            <div className="text-xs uppercase font-semibold text-navy-700">Estimated Portfolio Value</div>
            <div className="text-xl font-bold text-navy-900 mt-1">{formatMoney(data.estimated_valuation_cents)}</div>
          </div>
          {data.income_cap_valuation_cents !== undefined && (
            <div className="rounded-lg bg-teal-50 p-4">
              <div className="text-xs uppercase font-semibold text-teal-700">Income-Cap Indicator (5.5% Cap)</div>
              <div className="text-xl font-bold text-teal-900 mt-1">{formatMoney(data.income_cap_valuation_cents)}</div>
            </div>
          )}
        </div>
        <p className="text-xs text-slate-500 italic">{data.valuation_disclaimer}</p>
      </div>
    </div>
  );
}
