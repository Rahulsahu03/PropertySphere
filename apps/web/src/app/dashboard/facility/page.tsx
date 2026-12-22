'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { KpiCard, LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { apiFetch } from '@/lib/api';

interface Ticket {
  id: string;
  title: string;
  priority: string;
  status: string;
  category: string;
  property: { title: string };
}

export default function FacilityDashboardPage() {
  return (
    <RoleGuard allowedRoles={['FACILITY_MANAGER', 'ADMIN']}>
      <FacilityDashboardContent />
    </RoleGuard>
  );
}

function FacilityDashboardContent() {
  const { data: tickets, isLoading } = useQuery({
    queryKey: ['facility-tickets'],
    queryFn: () => apiFetch<Ticket[]>('/maintenance'),
  });

  if (isLoading) return <LoadingState label="Loading facility queue..." />;

  const list = tickets ?? [];
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Facility Manager Dashboard</h1>
          <p className="text-sm text-slate-600">Manage assigned properties, triage maintenance tickets, and record resolutions.</p>
        </div>
        <Link href="/maintenance" className="btn-primary">Open Ticket Queue</Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Open / Assigned" value={list.filter((t) => t.status === 'OPEN' || t.status === 'ASSIGNED').length} />
        <KpiCard title="In Progress" value={list.filter((t) => t.status === 'IN_PROGRESS').length} />
        <KpiCard title="Resolved" value={list.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length} />
      </div>

      <div className="card space-y-3">
        <h2 className="font-bold text-navy-800">Assigned Maintenance Queue</h2>
        {list.map((t) => (
          <div key={t.id} className="flex items-center justify-between border-b border-slate-100 pb-2 text-sm">
            <div>
              <div className="font-semibold text-navy-800">{t.title}</div>
              <div className="text-xs text-slate-500">{t.property.title} • {t.category}</div>
            </div>
            <div className="flex gap-2">
              <StatusBadge status={t.priority} />
              <StatusBadge status={t.status} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
