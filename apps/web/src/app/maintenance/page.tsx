'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { useAuth, useToast } from '@/components/Providers';
import { apiFetch } from '@/lib/api';

interface Ticket {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  property: { id: string; title: string };
}

export default function MaintenancePage() {
  return (
    <RoleGuard allowedRoles={['OWNER', 'ACTIVE_TENANT', 'FACILITY_MANAGER', 'ADMIN']}>
      <MaintenanceContent />
    </RoleGuard>
  );
}

function MaintenanceContent() {
  const { user } = useAuth();
  const { notify } = useToast();
  const qc = useQueryClient();

  const [propertyId, setPropertyId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Plumbing');
  const [priority, setPriority] = useState('MEDIUM');

  const { data: tickets, isLoading } = useQuery({
    queryKey: ['maintenance-tickets'],
    queryFn: () => apiFetch<Ticket[]>('/maintenance'),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/maintenance', {
        method: 'POST',
        body: JSON.stringify({ propertyId, title, description, category, priority }),
      });
      setTitle('');
      setDescription('');
      await qc.invalidateQueries({ queryKey: ['maintenance-tickets'] });
      notify('Maintenance ticket created!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create ticket', 'error');
    }
  };

  const handleStatus = async (id: string, status: string) => {
    try {
      await apiFetch(`/maintenance/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await qc.invalidateQueries({ queryKey: ['maintenance-tickets'] });
      notify(`Ticket moved to ${status}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Transition failed', 'error');
    }
  };

  if (isLoading) return <LoadingState label="Loading maintenance tickets..." />;
  const canResolve = user && ['OWNER', 'FACILITY_MANAGER', 'ADMIN'].includes(user.role);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-800">Maintenance Tickets</h1>

      <form onSubmit={handleCreate} className="card grid grid-cols-1 md:grid-cols-2 gap-3">
        <h2 className="md:col-span-2 font-bold text-navy-800">Report Maintenance Issue</h2>
        <input required value={propertyId} onChange={(e) => setPropertyId(e.target.value)} placeholder="Property UUID" className="input-field" />
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Issue Title" className="input-field" />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
          <option value="Plumbing">Plumbing</option>
          <option value="HVAC">HVAC</option>
          <option value="Electrical">Electrical</option>
          <option value="Security">Security</option>
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className="input-field">
          <option value="LOW">LOW</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="HIGH">HIGH</option>
          <option value="URGENT">URGENT</option>
        </select>
        <textarea required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue..." className="input-field md:col-span-2" />
        <button type="submit" className="btn-primary w-fit">Submit Ticket</button>
      </form>

      <div className="space-y-3">
        {(tickets ?? []).map((t) => (
          <div key={t.id} className="card flex flex-wrap justify-between items-center gap-4">
            <div>
              <h3 className="font-bold text-navy-800">{t.title}</h3>
              <p className="text-xs text-slate-500">{t.property.title} • {t.category}</p>
              <p className="text-sm text-slate-600 mt-1">{t.description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={t.priority} />
              <StatusBadge status={t.status} />
              {canResolve && t.status === 'OPEN' && (
                <button onClick={() => handleStatus(t.id, 'IN_PROGRESS')} className="btn-outline text-xs py-1">Start Work</button>
              )}
              {canResolve && (t.status === 'ASSIGNED' || t.status === 'IN_PROGRESS') && (
                <button onClick={() => handleStatus(t.id, 'RESOLVED')} className="btn-primary text-xs py-1">Resolve</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
