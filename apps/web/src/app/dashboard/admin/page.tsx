'use client';

import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KpiCard, LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { useToast } from '@/components/Providers';
import { apiFetch } from '@/lib/api';

interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
}

interface AuditItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  actor?: { email: string; role: string };
}

export default function AdminDashboardPage() {
  return (
    <RoleGuard allowedRoles={['ADMIN']}>
      <AdminDashboardContent />
    </RoleGuard>
  );
}

function AdminDashboardContent() {
  const qc = useQueryClient();
  const { notify } = useToast();

  const { data: users, isLoading: l1 } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => apiFetch<AdminUser[]>('/admin/users'),
  });
  const { data: logs, isLoading: l2 } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => apiFetch<AuditItem[]>('/admin/audit-logs?limit=25'),
  });

  const handleRoleChange = async (userId: string, role: string) => {
    try {
      await apiFetch(`/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      await qc.invalidateQueries({ queryKey: ['admin-users'] });
      notify('User role updated', 'success');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Update failed', 'error');
    }
  };

  if (l1 || l2) return <LoadingState label="Loading admin console..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">Administrator Console</h1>
        <p className="text-sm text-slate-600">Manage users, RBAC roles, audit logs, and platform health.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title="Total Users" value={(users ?? []).length} />
        <KpiCard title="Active Accounts" value={(users ?? []).filter((u) => u.isActive).length} />
        <KpiCard title="Recent Audit Events" value={(logs ?? []).length} />
      </div>

      <div className="card overflow-x-auto space-y-3">
        <h2 className="font-bold text-navy-800">User & Role Management</h2>
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2">Change Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(users ?? []).map((u) => (
              <tr key={u.id}>
                <td className="py-2.5 pr-4 font-medium text-navy-800">{u.fullName}</td>
                <td className="py-2.5 pr-4 text-slate-600">{u.email}</td>
                <td className="py-2.5 pr-4"><StatusBadge status={u.role} /></td>
                <td className="py-2.5">
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    className="input-field py-1 text-xs w-44"
                  >
                    <option value="OWNER">OWNER</option>
                    <option value="BROKER">BROKER</option>
                    <option value="PROSPECTIVE_TENANT">PROSPECTIVE_TENANT</option>
                    <option value="ACTIVE_TENANT">ACTIVE_TENANT</option>
                    <option value="FACILITY_MANAGER">FACILITY_MANAGER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card space-y-3">
        <h2 className="font-bold text-navy-800">Security & Lifecycle Audit Log</h2>
        <div className="space-y-2 text-xs">
          {(logs ?? []).map((log) => (
            <div key={log.id} className="flex flex-wrap justify-between border-b border-slate-100 pb-2">
              <span>
                <strong className="text-navy-800">{log.action}</strong> on {log.entityType} ({log.entityId.slice(0, 8)}…)
              </span>
              <span className="text-slate-500">
                {log.actor?.email ?? 'System'} • {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
