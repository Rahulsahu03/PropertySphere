'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { useAuth, useToast } from '@/components/Providers';
import { apiFetch } from '@/lib/api';

interface InquiryItem {
  id: string;
  message: string;
  response?: string;
  status: string;
  listing: { title: string };
  user: { fullName: string; email: string };
}

export default function ManageInquiriesPage() {
  return (
    <RoleGuard allowedRoles={['OWNER', 'BROKER', 'PROSPECTIVE_TENANT', 'ACTIVE_TENANT', 'ADMIN']}>
      <ManageInquiriesContent />
    </RoleGuard>
  );
}

function ManageInquiriesContent() {
  const { user } = useAuth();
  const { notify } = useToast();
  const qc = useQueryClient();
  const [replyById, setReplyById] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['inquiries'],
    queryFn: () => apiFetch<InquiryItem[]>('/inquiries'),
  });

  const handleRespond = async (id: string) => {
    try {
      await apiFetch(`/inquiries/${id}/respond`, {
        method: 'PATCH',
        body: JSON.stringify({ response: replyById[id] ?? '', status: 'RESPONDED' }),
      });
      await qc.invalidateQueries({ queryKey: ['inquiries'] });
      notify('Response sent!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to respond', 'error');
    }
  };

  if (isLoading) return <LoadingState label="Loading inquiries..." />;

  const canRespond = user && ['OWNER', 'BROKER', 'ADMIN'].includes(user.role);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-800">Inquiry Management</h1>
      <div className="space-y-4">
        {(data ?? []).map((inq) => (
          <div key={inq.id} className="card space-y-2">
            <div className="flex justify-between items-start gap-2">
              <div>
                <h3 className="font-bold text-navy-800">{inq.listing.title}</h3>
                <p className="text-xs text-slate-500">From: {inq.user.fullName} ({inq.user.email})</p>
              </div>
              <StatusBadge status={inq.status} />
            </div>
            <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg">{inq.message}</p>
            {inq.response && (
              <p className="text-sm text-teal-800 bg-teal-50 p-3 rounded-lg">
                <strong>Response:</strong> {inq.response}
              </p>
            )}
            {canRespond && inq.status === 'OPEN' && (
              <div className="flex gap-2 pt-2">
                <input
                  value={replyById[inq.id] ?? ''}
                  onChange={(e) => setReplyById((prev) => ({ ...prev, [inq.id]: e.target.value }))}
                  placeholder="Write your response..."
                  className="input-field"
                />
                <button onClick={() => handleRespond(inq.id)} className="btn-primary shrink-0">Send</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
