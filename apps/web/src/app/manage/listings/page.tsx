'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { useToast } from '@/components/Providers';
import { apiFetch, formatMoney } from '@/lib/api';
import type { ListingItem } from '@/components/PropertyCard';

export default function ManageListingsPage() {
  return (
    <RoleGuard allowedRoles={['OWNER', 'BROKER', 'ADMIN']}>
      <ManageListingsContent />
    </RoleGuard>
  );
}

function ManageListingsContent() {
  const qc = useQueryClient();
  const { notify } = useToast();
  const [unitId, setUnitId] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [rentDollars, setRentDollars] = useState('2600');

  const { data: listings, isLoading } = useQuery({
    queryKey: ['manage-listings'],
    queryFn: () => apiFetch<Array<ListingItem & { status: string }>>('/listings?limit=50'),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/listings', {
        method: 'POST',
        body: JSON.stringify({
          unitId,
          title,
          summary,
          askingRentCents: Math.round(Number(rentDollars) * 100),
          availableFrom: new Date().toISOString(),
          status: 'PUBLISHED',
        }),
      });
      setTitle('');
      setSummary('');
      await qc.invalidateQueries({ queryKey: ['manage-listings'] });
      notify('Listing published!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create listing', 'error');
    }
  };

  const handleStatus = async (id: string, status: string) => {
    try {
      await apiFetch(`/listings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await qc.invalidateQueries({ queryKey: ['manage-listings'] });
      notify(`Listing ${status}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Status update failed', 'error');
    }
  };

  if (isLoading) return <LoadingState label="Loading listings..." />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-800">Listing Management</h1>

      <form onSubmit={handleCreate} className="card grid grid-cols-1 md:grid-cols-2 gap-4">
        <h2 className="md:col-span-2 font-bold text-navy-800">Create New Listing</h2>
        <input required value={unitId} onChange={(e) => setUnitId(e.target.value)} placeholder="Unit UUID" className="input-field" />
        <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Listing Title" className="input-field" />
        <input required type="number" value={rentDollars} onChange={(e) => setRentDollars(e.target.value)} placeholder="Asking Rent ($)" className="input-field" />
        <input required value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Summary (min 10 chars)" className="input-field" />
        <button type="submit" className="btn-primary md:col-span-2 w-fit">Publish Listing</button>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2 pr-4">Listing</th>
              <th className="py-2 pr-4">Rent</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(listings ?? []).map((l) => (
              <tr key={l.id}>
                <td className="py-3 pr-4 font-medium text-navy-800">{l.title}</td>
                <td className="py-3 pr-4">{formatMoney(l.askingRentCents)}</td>
                <td className="py-3 pr-4"><StatusBadge status={l.status} /></td>
                <td className="py-3 flex gap-2">
                  <button onClick={() => handleStatus(l.id, 'PAUSED')} className="btn-outline text-xs py-1 px-2">Pause</button>
                  <button onClick={() => handleStatus(l.id, 'CLOSED')} className="btn-outline text-xs py-1 px-2">Close</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
