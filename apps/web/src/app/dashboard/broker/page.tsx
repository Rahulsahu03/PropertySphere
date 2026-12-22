'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { KpiCard, LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { apiFetch } from '@/lib/api';

export default function BrokerDashboardPage() {
  return (
    <RoleGuard allowedRoles={['BROKER', 'ADMIN']}>
      <BrokerDashboardContent />
    </RoleGuard>
  );
}

function BrokerDashboardContent() {
  const { data: inquiries, isLoading: l1 } = useQuery({
    queryKey: ['broker-inquiries'],
    queryFn: () => apiFetch<Array<{ id: string; message: string; status: string; listing: { title: string } }>>('/inquiries'),
  });
  const { data: visits, isLoading: l2 } = useQuery({
    queryKey: ['broker-visits'],
    queryFn: () => apiFetch<Array<{ id: string; scheduledAt: string; status: string; listing: { title: string } }>>('/visits'),
  });
  const { data: apps, isLoading: l3 } = useQuery({
    queryKey: ['broker-apps'],
    queryFn: () => apiFetch<Array<{ id: string; status: string; listing: { title: string }; applicant: { fullName: string } }>>('/applications'),
  });

  if (l1 || l2 || l3) return <LoadingState label="Loading Broker CRM..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Broker CRM</h1>
          <p className="text-sm text-slate-600">Coordinate authorized listings, prospect inquiries, site visits, and application reviews.</p>
        </div>
        <Link href="/manage/listings" className="btn-primary">Manage Listings</Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Open Inquiries" value={(inquiries ?? []).filter((i) => i.status === 'OPEN').length} />
        <KpiCard title="Scheduled Visits" value={(visits ?? []).length} />
        <KpiCard title="Active Applications" value={(apps ?? []).length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-navy-800">Recent Inquiries</h2>
            <Link href="/manage/inquiries" className="text-xs font-semibold text-teal-700 hover:underline">Manage →</Link>
          </div>
          {(inquiries ?? []).slice(0, 5).map((inq) => (
            <div key={inq.id} className="border-b border-slate-100 pb-2 text-sm flex justify-between gap-2">
              <div>
                <div className="font-medium text-navy-800">{inq.listing.title}</div>
                <div className="text-xs text-slate-500">{inq.message}</div>
              </div>
              <StatusBadge status={inq.status} />
            </div>
          ))}
        </div>

        <div className="card space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-navy-800">Upcoming Site Visits</h2>
            <Link href="/manage/visits" className="text-xs font-semibold text-teal-700 hover:underline">Manage →</Link>
          </div>
          {(visits ?? []).slice(0, 5).map((v) => (
            <div key={v.id} className="border-b border-slate-100 pb-2 text-sm flex justify-between gap-2">
              <div>
                <div className="font-medium text-navy-800">{v.listing.title}</div>
                <div className="text-xs text-slate-500">{new Date(v.scheduledAt).toLocaleString()}</div>
              </div>
              <StatusBadge status={v.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
