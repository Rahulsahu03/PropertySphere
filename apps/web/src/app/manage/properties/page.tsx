'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LoadingState, StatusBadge } from '@/components/UiStates';
import { RoleGuard } from '@/components/RoleGuard';
import { useToast } from '@/components/Providers';
import { apiFetch, formatMoney } from '@/lib/api';

interface PropertyItem {
  id: string;
  title: string;
  city: string;
  state: string;
  propertyType: string;
  units: Array<{ id: string; unitNumber: string; bedrooms: number; bathrooms: number; monthlyRentCents: number; status: string }>;
}

export default function ManagePropertiesPage() {
  return (
    <RoleGuard allowedRoles={['OWNER', 'ADMIN']}>
      <ManagePropertiesContent />
    </RoleGuard>
  );
}

function ManagePropertiesContent() {
  const qc = useQueryClient();
  const { notify } = useToast();
  const [title, setTitle] = useState('');
  const [city, setCity] = useState('Seattle');
  const [state, setState] = useState('WA');
  const [address, setAddress] = useState('');
  const [unitNumber, setUnitNumber] = useState('');
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [rentDollars, setRentDollars] = useState('2500');

  const { data: properties, isLoading } = useQuery({
    queryKey: ['manage-properties'],
    queryFn: () => apiFetch<PropertyItem[]>('/properties'),
  });

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/properties', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description: `${title} — modern managed residential property.`,
          propertyType: 'APARTMENT',
          addressLine1: address,
          city,
          state,
          postalCode: '98101',
          latitude: 47.6062,
          longitude: -122.3321,
          amenities: ['In-Unit Laundry', 'Smart Locks'],
        }),
      });
      setTitle('');
      setAddress('');
      await qc.invalidateQueries({ queryKey: ['manage-properties'] });
      notify('Property created!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create property', 'error');
    }
  };

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPropertyId) return;
    try {
      const cents = Math.round(Number(rentDollars) * 100);
      await apiFetch(`/properties/${selectedPropertyId}/units`, {
        method: 'POST',
        body: JSON.stringify({
          unitNumber,
          bedrooms: 2,
          bathrooms: 2,
          areaSqFt: 980,
          monthlyRentCents: cents,
          securityDepositCents: cents,
        }),
      });
      setUnitNumber('');
      await qc.invalidateQueries({ queryKey: ['manage-properties'] });
      notify('Unit added!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add unit', 'error');
    }
  };

  if (isLoading) return <LoadingState label="Loading properties..." />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy-800">Property & Unit Management</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleCreateProperty} className="card space-y-3">
          <h2 className="font-bold text-navy-800">Add New Property</h2>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Property Title" className="input-field" />
          <input required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street Address" className="input-field" />
          <div className="grid grid-cols-2 gap-3">
            <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="input-field" />
            <input required value={state} onChange={(e) => setState(e.target.value)} placeholder="State" className="input-field" />
          </div>
          <button type="submit" className="btn-primary">Create Property</button>
        </form>

        <form onSubmit={handleAddUnit} className="card space-y-3">
          <h2 className="font-bold text-navy-800">Add Unit to Property</h2>
          <select required value={selectedPropertyId} onChange={(e) => setSelectedPropertyId(e.target.value)} className="input-field">
            <option value="">Select Property...</option>
            {(properties ?? []).map((p) => (
              <option key={p.id} value={p.id}>{p.title} ({p.city})</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input required value={unitNumber} onChange={(e) => setUnitNumber(e.target.value)} placeholder="Unit # (e.g. 404)" className="input-field" />
            <input required type="number" value={rentDollars} onChange={(e) => setRentDollars(e.target.value)} placeholder="Monthly Rent ($)" className="input-field" />
          </div>
          <button type="submit" className="btn-navy">Add Unit</button>
        </form>
      </div>

      <div className="space-y-4">
        {(properties ?? []).map((p) => (
          <div key={p.id} className="card space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-navy-800">{p.title}</h3>
                <p className="text-xs text-slate-500">{p.city}, {p.state} • {p.propertyType}</p>
              </div>
              <span className="text-xs font-semibold text-teal-700">{p.units.length} units</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {p.units.map((u) => (
                <div key={u.id} className="rounded-lg border border-slate-200 p-3 flex justify-between items-center text-sm">
                  <div>
                    <div className="font-semibold text-navy-800">Unit {u.unitNumber}</div>
                    <div className="text-xs text-slate-500">{u.bedrooms}bd/{u.bathrooms}ba • {formatMoney(u.monthlyRentCents)}</div>
                  </div>
                  <StatusBadge status={u.status} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
