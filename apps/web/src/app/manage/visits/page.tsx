'use client';

import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { useAuth, useToast } from '@/components/Providers';
import { apiFetch } from '@/lib/api';

interface VisitItem {
  id: string;
  scheduledAt: string;
  status: string;
  notes?: string;
  listing: { title: string };
  user: { fullName: string };
}

export default function ManageVisitsPage() {
  return (
    <RoleGuard allowedRoles={['OWNER', 'BROKER', 'PROSPECTIVE_TENANT', 'ACTIVE_TENANT', 'ADMIN']}>
      <ManageVisitsContent />
    </RoleGuard>
  );
}

function ManageVisitsContent() {
  const { user } = useAuth();
  const { notify } = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['visits'],
    queryFn: () => apiFetch<VisitItem[]>('/visits'),
  });

  const handleUpdate = async (id: string, status: string) => {
    try {
      await apiFetch(`/visits/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await qc.invalidateQueries({ queryKey: ['visits'] });
      notify(`Visit ${status}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  if (isLoading) return <LoadingState label="Loading site visits..." />;
  const canManage = user && ['OWNER', 'BROKER', 'ADMIN'].includes(user.role);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-800">Site Visit Scheduling</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2 pr-4">Listing</th>
              <th className="py-2 pr-4">Visitor</th>
              <th className="py-2 pr-4">Scheduled</th>
              <th className="py-2 pr-4">Status</th>
              {canManage && <th className="py-2">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(data ?? []).map((v) => (
              <tr key={v.id}>
                <td className="py-3 pr-4 font-medium text-navy-800">{v.listing.title}</td>
                <td className="py-3 pr-4">{v.user.fullName}</td>
                <td className="py-3 pr-4 text-slate-600">{new Date(v.scheduledAt).toLocaleString()}</td>
                <td className="py-3 pr-4"><StatusBadge status={v.status} /></td>
                {canManage && (
                  <td className="py-3 flex gap-2">
                    <button onClick={() => handleUpdate(v.id, 'CONFIRMED')} className="btn-primary text-xs py-1 px-2">Confirm</button>
                    <button onClick={() => handleUpdate(v.id, 'COMPLETED')} className="btn-outline text-xs py-1 px-2">Complete</button>
                    <button onClick={() => handleUpdate(v.id, 'CANCELLED')} className="btn-outline text-xs py-1 px-2">Cancel</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
