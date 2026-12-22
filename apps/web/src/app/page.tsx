'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Building2, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { PropertyCard, type ListingItem } from '@/components/PropertyCard';
import { LoadingState } from '@/components/UiStates';
import { apiFetch } from '@/lib/api';

export default function HomePage() {
  const { data: listings, isLoading } = useQuery({
    queryKey: ['featured-listings'],
    queryFn: () => apiFetch<ListingItem[]>('/listings?limit=6'),
  });

  return (
    <div className="space-y-10">
      {/* Hero */}
      <section className="rounded-2xl bg-gradient-to-br from-navy-800 via-navy-700 to-teal-700 p-8 lg:p-12 text-white shadow-lg">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-100">
            <Sparkles className="h-3.5 w-3.5" /> Unified Rental Lifecycle & Facility Platform
          </span>
          <h1 className="text-3xl lg:text-5xl font-bold tracking-tight">
            Modern Property Listings, Leases & Operations in One Place
          </h1>
          <p className="text-slate-200 text-base lg:text-lg">
            PropertySphere connects owners, brokers, prospective tenants, active residents, facility managers, and administrators with end-to-end transactional integrity.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/search" className="btn-primary px-6 py-3">
              Search Properties
            </Link>
            <Link href="/map" className="rounded-lg bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition">
              Geospatial Map Search
            </Link>
            <Link href="/login" className="rounded-lg border border-white/30 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition">
              Sign In to Portal
            </Link>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <Building2 className="h-6 w-6 text-teal-600 mb-2" />
          <h2 className="font-bold text-navy-800">6 Role-Based Portals</h2>
          <p className="text-sm text-slate-600 mt-1">
            Dedicated workflows for Owners, Brokers, Prospective & Active Tenants, Facility Managers, and Admins.
          </p>
        </div>
        <div className="card">
          <ShieldCheck className="h-6 w-6 text-teal-600 mb-2" />
          <h2 className="font-bold text-navy-800">Zero Overlapping Leases</h2>
          <p className="text-sm text-slate-600 mt-1">
            Enforced at both application transaction level and PostgreSQL GiST exclusion constraint level.
          </p>
        </div>
        <div className="card">
          <MapPin className="h-6 w-6 text-teal-600 mb-2" />
          <h2 className="font-bold text-navy-800">FastAPI Geospatial & Analytics</h2>
          <p className="text-sm text-slate-600 mt-1">
            Haversine radius search, area rent analytics, and Decimal-precise yield & occupancy metrics.
          </p>
        </div>
      </section>

      {/* Featured Listings */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-navy-800">Featured Listings</h2>
          <Link href="/search" className="text-sm font-semibold text-teal-700 hover:underline">
            View all listings →
          </Link>
        </div>
        {isLoading ? (
          <LoadingState label="Loading featured listings..." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(listings ?? []).map((item) => (
              <PropertyCard key={item.id} listing={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
