'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ConfirmDialog, LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { useAuth, useToast } from '@/components/Providers';
import { apiFetch, formatMoney } from '@/lib/api';

interface LeaseItem {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  monthlyRentCents: number;
  signedByTenantAt?: string | null;
  signedByOwnerAt?: string | null;
  unit: { unitNumber: string; property: { title: string } };
  tenant: { fullName: string };
}

export default function LeasesPage() {
  return (
    <RoleGuard allowedRoles={['OWNER', 'ACTIVE_TENANT', 'ADMIN']}>
      <LeasesContent />
    </RoleGuard>
  );
}

function LeasesContent() {
  const { user } = useAuth();
  const { notify } = useToast();
  const qc = useQueryClient();
  const [terminateId, setTerminateId] = useState<string | null>(null);

  const { data: leases, isLoading } = useQuery({
    queryKey: ['leases'],
    queryFn: () => apiFetch<LeaseItem[]>('/leases'),
  });

  const action = async (path: string, successMsg: string, body?: unknown) => {
    try {
      await apiFetch(path, {
        method: 'POST',
        body: body ? JSON.stringify(body) : undefined,
      });
      await qc.invalidateQueries({ queryKey: ['leases'] });
      notify(successMsg, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Lease action failed', 'error');
    }
  };

  if (isLoading) return <LoadingState label="Loading leases..." />;
  const isOwnerOrAdmin = user && (user.role === 'OWNER' || user.role === 'ADMIN');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">Lease Lifecycle Dashboard</h1>
        <p className="text-sm text-slate-600">
          Draft → Sandbox E-Sign → Activate (with PostgreSQL non-overlap enforcement & automatic rent schedule generation).
        </p>
      </div>

      <div className="space-y-4">
        {(leases ?? []).map((lease) => (
          <div key={lease.id} className="card space-y-3">
            <div className="flex flex-wrap justify-between items-start gap-2">
              <div>
                <h3 className="font-bold text-navy-800">
                  {lease.unit.property.title} — Unit {lease.unit.unitNumber}
                </h3>
                <p className="text-sm text-slate-600">
                  Tenant: {lease.tenant.fullName} • {formatMoney(lease.monthlyRentCents)}/mo
                </p>
                <p className="text-xs text-slate-500">
                  {new Date(lease.startDate).toLocaleDateString()} to {new Date(lease.endDate).toLocaleDateString()}
                </p>
              </div>
              <StatusBadge status={lease.status} />
            </div>

            <div className="flex flex-wrap gap-2 text-xs text-slate-600">
              <span>Tenant Signed: {lease.signedByTenantAt ? 'Yes' : 'Pending'}</span>
              <span>•</span>
              <span>Owner Signed: {lease.signedByOwnerAt ? 'Yes' : 'Pending'}</span>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {isOwnerOrAdmin && lease.status === 'DRAFT' && (
                <button onClick={() => action(`/leases/${lease.id}/send-contract`, 'Contract sent to sandbox e-sign')} className="btn-outline text-xs">
                  Send Contract (Sandbox)
                </button>
              )}
              {(lease.status === 'DRAFT' || lease.status === 'PENDING_SIGNATURE') && (
                <button onClick={() => action(`/leases/${lease.id}/sign`, 'Sandbox signature recorded')} className="btn-navy text-xs">
                  Sign Contract (Sandbox)
                </button>
              )}
              {isOwnerOrAdmin && (lease.status === 'PENDING_SIGNATURE' || lease.status === 'DRAFT') && (
                <button onClick={() => action(`/leases/${lease.id}/activate`, 'Lease activated and rent schedules generated!')} className="btn-primary text-xs">
                  Activate Lease
                </button>
              )}
              {isOwnerOrAdmin && lease.status === 'ACTIVE' && (
                <button onClick={() => setTerminateId(lease.id)} className="btn-outline text-xs text-red-600">
                  Terminate Lease
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(terminateId)}
        title="Terminate Active Lease?"
        message="This will mark the lease as TERMINATED and release the unit back to AVAILABLE."
        onCancel={() => setTerminateId(null)}
        onConfirm={async () => {
          if (terminateId) {
            await action(`/leases/${terminateId}/terminate`, 'Lease terminated', { reason: 'Terminated via dashboard' });
          }
          setTerminateId(null);
        }}
      />
    </div>
  );
}
