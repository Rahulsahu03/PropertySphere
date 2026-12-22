'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { PropertyCard, type ListingItem } from '@/components/PropertyCard';
import { EmptyState, ErrorState, LoadingState } from '@/components/UiStates';
import { apiFetch } from '@/lib/api';

export default function SearchPage() {
  const [city, setCity] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [maxRentDollars, setMaxRentDollars] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const params = new URLSearchParams();
  if (city) params.set('city', city);
  if (propertyType) params.set('propertyType', propertyType);
  if (maxRentDollars) params.set('maxRentCents', String(Number(maxRentDollars) * 100));
  if (bedrooms) params.set('bedrooms', bedrooms);
  if (q) params.set('q', q);
  params.set('page', String(page));
  params.set('limit', '9');

  const { data, isLoading, error } = useQuery({
    queryKey: ['listings-search', city, propertyType, maxRentDollars, bedrooms, q, page],
    queryFn: () => apiFetch<ListingItem[]>(`/listings?${params.toString()}`),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">Property Search</h1>
        <p className="text-sm text-slate-600">Filter verified rental units by city, property type, bedrooms, and budget.</p>
      </div>

      <div className="card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Keyword..."
            className="input-field pl-9"
          />
        </div>
        <input
          value={city}
          onChange={(e) => { setCity(e.target.value); setPage(1); }}
          placeholder="City (e.g. Seattle)"
          className="input-field"
        />
        <select
          value={propertyType}
          onChange={(e) => { setPropertyType(e.target.value); setPage(1); }}
          className="input-field"
        >
          <option value="">All Property Types</option>
          <option value="APARTMENT">Apartment</option>
          <option value="CONDO">Condo</option>
          <option value="TOWNHOUSE">Townhouse</option>
          <option value="HOUSE">House</option>
          <option value="COMMERCIAL">Commercial</option>
        </select>
        <input
          type="number"
          value={maxRentDollars}
          onChange={(e) => { setMaxRentDollars(e.target.value); setPage(1); }}
          placeholder="Max Rent ($/mo)"
          className="input-field"
        />
        <select
          value={bedrooms}
          onChange={(e) => { setBedrooms(e.target.value); setPage(1); }}
          className="input-field"
        >
          <option value="">Any Bedrooms</option>
          <option value="1">1+ Bed</option>
          <option value="2">2+ Beds</option>
          <option value="3">3+ Beds</option>
        </select>
      </div>

      {isLoading ? (
        <LoadingState label="Searching properties..." />
      ) : error ? (
        <ErrorState message={error instanceof Error ? error.message : 'Failed to load listings'} />
      ) : !data || data.length === 0 ? (
        <EmptyState
          title="No matching listings"
          description="Try broadening your city, rent budget, or bedroom filters."
          action={
            <button
              onClick={() => { setCity(''); setPropertyType(''); setMaxRentDollars(''); setBedrooms(''); setQ(''); }}
              className="btn-outline"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.map((item) => (
              <PropertyCard key={item.id} listing={item} />
            ))}
          </div>
          <div className="flex justify-center gap-2 pt-4">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-outline">
              Previous
            </button>
            <span className="px-4 py-2 text-sm text-slate-600">Page {page}</span>
            <button disabled={data.length < 9} onClick={() => setPage((p) => p + 1)} className="btn-outline">
              Next
            </button>
          </div>
        </>
      )}
    </div>
  );
}
