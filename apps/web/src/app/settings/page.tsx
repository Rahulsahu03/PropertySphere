'use client';

import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth, useToast } from '@/components/Providers';
import { LoadingState } from '@/components/UiStates';
import { apiFetch } from '@/lib/api';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export default function SettingsPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const qc = useQueryClient();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['my-notifications'],
    queryFn: () => apiFetch<NotificationItem[]>('/notifications'),
    enabled: Boolean(user),
  });

  const markRead = async (id: string) => {
    await apiFetch(`/notifications/${id}/read`, { method: 'PATCH' });
    await qc.invalidateQueries({ queryKey: ['my-notifications'] });
    notify('Marked as read', 'success');
  };

  if (!user) return <div className="card">Please sign in to view your profile and notifications.</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-800">Profile & Settings</h1>

      <div className="card space-y-2 max-w-xl">
        <h2 className="font-bold text-navy-800">Account Information</h2>
        <div className="text-sm"><strong>Name:</strong> {user.fullName}</div>
        <div className="text-sm"><strong>Email:</strong> {user.email}</div>
        <div className="text-sm"><strong>Role:</strong> {user.role}</div>
      </div>

      <div className="card space-y-3">
        <h2 className="font-bold text-navy-800">Notifications</h2>
        {isLoading ? (
          <LoadingState label="Loading notifications..." />
        ) : (
          <div className="space-y-2">
            {(notifications ?? []).map((n) => (
              <div key={n.id} className={`rounded-lg border p-3 flex justify-between items-center gap-3 ${n.isRead ? 'bg-slate-50 border-slate-200' : 'bg-teal-50 border-teal-200'}`}>
                <div>
                  <div className="text-sm font-semibold text-navy-800">{n.title}</div>
                  <div className="text-xs text-slate-600">{n.body}</div>
                </div>
                {!n.isRead && (
                  <button onClick={() => markRead(n.id)} className="btn-outline text-xs py-1">Mark Read</button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
