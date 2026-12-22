'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { MapPin } from 'lucide-react';
import { KpiCard, LoadingState, ErrorState } from '@/components/UiStates';
import { apiFetch, formatMoney } from '@/lib/api';

interface GeoResponse {
  items: Array<{
    id: string;
    title: string;
    city: string;
    state: string;
    property_type: string;
    asking_rent_cents: number;
    bedrooms: number;
    bathrooms: number;
    distance_km: number;
  }>;
  total: number;
  source: string;
  area_analytics?: {
    matching_count: number;
    avg_rent_cents: number;
    min_rent_cents: number;
    max_rent_cents: number;
    avg_distance_km: number;
  };
}

const PRESET_CITIES = [
  { name: 'Seattle, WA', lat: 47.6062, lng: -122.3321 },
  { name: 'Austin, TX', lat: 30.2672, lng: -97.7431 },
  { name: 'Denver, CO', lat: 39.7392, lng: -104.9903 },
  { name: 'Chicago, IL', lat: 41.8781, lng: -87.6298 },
  { name: 'Boston, MA', lat: 42.3601, lng: -71.0589 },
];

export default function MapSearchPage() {
  const [lat, setLat] = useState(47.6062);
  const [lng, setLng] = useState(-122.3321);
  const [radiusKm, setRadiusKm] = useState(30);

  const { data, isLoading, error } = useQuery({
    queryKey: ['geo-search', lat, lng, radiusKm],
    queryFn: () => apiFetch<GeoResponse>(`/listings/geospatial?lat=${lat}&lng=${lng}&radiusKm=${radiusKm}`),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-800">Geospatial Map Search</h1>
        <p className="text-sm text-slate-600">
          Powered by FastAPI Haversine radius search with distance sorting and area rent analytics.
        </p>
      </div>

      <div className="card space-y-4">
        <div className="flex flex-wrap gap-2">
          {PRESET_CITIES.map((c) => (
            <button
              key={c.name}
              onClick={() => { setLat(c.lat); setLng(c.lng); }}
              className="btn-outline text-xs py-1.5 px-3"
            >
              <MapPin className="h-3.5 w-3.5 mr-1 text-teal-600" />
              {c.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Latitude</label>
            <input type="number" step="0.0001" value={lat} onChange={(e) => setLat(Number(e.target.value))} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Longitude</label>
            <input type="number" step="0.0001" value={lng} onChange={(e) => setLng(Number(e.target.value))} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Radius (km): {radiusKm} km</label>
            <input type="range" min={5} max={500} value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))} className="w-full accent-teal-600" />
          </div>
        </div>
      </div>

      {isLoading ? (
        <LoadingState label="Computing Haversine distances..." />
      ) : error ? (
        <ErrorState message={error instanceof Error ? error.message : 'Geospatial search failed'} />
      ) : (
        <>
          {data?.area_analytics && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiCard title="Matches in Radius" value={data.area_analytics.matching_count} subtitle={`Source: ${data.source}`} />
              <KpiCard title="Average Rent" value={formatMoney(data.area_analytics.avg_rent_cents)} />
              <KpiCard title="Rent Range" value={`${formatMoney(data.area_analytics.min_rent_cents)} - ${formatMoney(data.area_analytics.max_rent_cents)}`} />
              <KpiCard title="Avg Distance" value={`${data.area_analytics.avg_distance_km} km`} />
            </div>
          )}

          <div className="card overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-3 pr-4">Listing</th>
                  <th className="py-3 pr-4">City</th>
                  <th className="py-3 pr-4">Type</th>
                  <th className="py-3 pr-4">Distance</th>
                  <th className="py-3 pr-4">Rent</th>
                  <th className="py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.items ?? []).map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 font-medium text-navy-800">{item.title}</td>
                    <td className="py-3 pr-4 text-slate-600">{item.city}, {item.state}</td>
                    <td className="py-3 pr-4 text-slate-600">{item.property_type}</td>
                    <td className="py-3 pr-4 font-semibold text-teal-700">{item.distance_km} km</td>
                    <td className="py-3 pr-4">{formatMoney(item.asking_rent_cents)}</td>
                    <td className="py-3">
                      <Link href={`/properties/${item.id}`} className="text-teal-700 font-semibold hover:underline">
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
