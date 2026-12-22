'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { useAuth, useToast } from '@/components/Providers';
import { apiFetch, formatMoney } from '@/lib/api';

interface AppItem {
  id: string;
  status: string;
  monthlyIncomeCents: number;
  employmentInfo: string;
  desiredMoveInDate: string;
  leaseTermMonths: number;
  listing: { title: string; askingRentCents: number; unit: { securityDepositCents: number } };
  applicant: { fullName: string; email: string };
  lease?: { id: string; status: string } | null;
}

export default function ManageApplicationsPage() {
  return (
    <RoleGuard allowedRoles={['OWNER', 'BROKER', 'PROSPECTIVE_TENANT', 'ACTIVE_TENANT', 'ADMIN']}>
      <ManageApplicationsContent />
    </RoleGuard>
  );
}

function ManageApplicationsContent() {
  const { user } = useAuth();
  const { notify } = useToast();
  const qc = useQueryClient();
  const router = useRouter();

  const { data, isLoading } = useQuery({
    queryKey: ['applications'],
    queryFn: () => apiFetch<AppItem[]>('/applications'),
  });

  const handleReview = async (id: string, status: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED') => {
    try {
      await apiFetch(`/applications/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await qc.invalidateQueries({ queryKey: ['applications'] });
      notify(`Application ${status}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Review failed', 'error');
    }
  };

  const handleCreateLease = async (app: AppItem) => {
    try {
      const start = new Date(app.desiredMoveInDate);
      const end = new Date(start);
      end.setMonth(end.getMonth() + app.leaseTermMonths);
      await apiFetch('/leases', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: app.id,
          startDate: start.toISOString(),
          endDate: end.toISOString(),
          monthlyRentCents: app.listing.askingRentCents,
          securityDepositCents: app.listing.unit.securityDepositCents,
          dueDayOfMonth: 1,
        }),
      });
      notify('Draft lease created!', 'success');
      router.push('/leases');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create lease', 'error');
    }
  };

  if (isLoading) return <LoadingState label="Loading applications..." />;

  const canReview = user && ['OWNER', 'BROKER', 'ADMIN'].includes(user.role);
  const canApprove = user && ['OWNER', 'ADMIN'].includes(user.role);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-800">Application Management</h1>
      <div className="space-y-4">
        {(data ?? []).map((app) => (
          <div key={app.id} className="card flex flex-wrap justify-between items-center gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-navy-800">{app.listing.title}</h3>
                <StatusBadge status={app.status} />
              </div>
              <p className="text-sm text-slate-600">
                Applicant: {app.applicant.fullName} ({app.applicant.email}) • Income: {formatMoney(app.monthlyIncomeCents)}/mo
              </p>
              <p className="text-xs text-slate-500">Employment: {app.employmentInfo} • Move-in: {new Date(app.desiredMoveInDate).toLocaleDateString()}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {canReview && app.status === 'SUBMITTED' && (
                <button onClick={() => handleReview(app.id, 'UNDER_REVIEW')} className="btn-outline text-xs">Mark Under Review</button>
              )}
              {canApprove && (app.status === 'SUBMITTED' || app.status === 'UNDER_REVIEW') && (
                <>
                  <button onClick={() => handleReview(app.id, 'APPROVED')} className="btn-primary text-xs">Approve</button>
                  <button onClick={() => handleReview(app.id, 'REJECTED')} className="btn-outline text-xs text-red-600">Reject</button>
                </>
              )}
              {canApprove && app.status === 'APPROVED' && !app.lease && (
                <button onClick={() => handleCreateLease(app)} className="btn-navy text-xs">Create Draft Lease</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
