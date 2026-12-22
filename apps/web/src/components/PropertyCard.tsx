'use client';

import React from 'react';
import Link from 'next/link';
import { BedDouble, Bath, MapPin, Maximize2 } from 'lucide-react';
import { formatMoney } from '@/lib/api';

export interface ListingItem {
  id: string;
  title: string;
  summary: string;
  askingRentCents: number;
  featured?: boolean;
  unit: {
    id: string;
    unitNumber: string;
    bedrooms: number;
    bathrooms: number;
    areaSqFt: number;
    status: string;
    property: {
      id: string;
      title: string;
      city: string;
      state: string;
      propertyType: string;
      imageUrls: string[];
    };
  };
}

export function PropertyCard({ listing }: { listing: ListingItem }) {
  const image =
    listing.unit.property.imageUrls?.[0] ??
    'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=80';

  return (
    <div className="card p-0 overflow-hidden flex flex-col justify-between hover:shadow-md transition">
      <div>
        <div className="relative h-48 w-full bg-slate-200">
          <img src={image} alt={listing.title} className="h-full w-full object-cover" />
          <span className="absolute top-3 left-3 rounded-full bg-navy-800/90 px-3 py-1 text-xs font-semibold text-white">
            {listing.unit.property.propertyType}
          </span>
          {listing.featured && (
            <span className="absolute top-3 right-3 rounded-full bg-teal-600 px-3 py-1 text-xs font-semibold text-white">
              Featured
            </span>
          )}
        </div>
        <div className="p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-bold text-navy-800 truncate">{listing.title}</h3>
            <span className="text-base font-bold text-teal-700 shrink-0">
              {formatMoney(listing.askingRentCents)}/mo
            </span>
          </div>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-teal-600" />
            {listing.unit.property.city}, {listing.unit.property.state}
          </p>
          <p className="mt-2 text-xs text-slate-600 line-clamp-2">{listing.summary}</p>
          <div className="mt-3 flex items-center gap-4 text-xs text-slate-600 border-t border-slate-100 pt-3">
            <span className="flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" /> {listing.unit.bedrooms} bd</span>
            <span className="flex items-center gap-1"><Bath className="h-3.5 w-3.5" /> {listing.unit.bathrooms} ba</span>
            <span className="flex items-center gap-1"><Maximize2 className="h-3.5 w-3.5" /> {listing.unit.areaSqFt} sqft</span>
          </div>
        </div>
      </div>
      <div className="px-4 pb-4">
        <Link href={`/properties/${listing.id}`} className="btn-navy w-full text-center">
          View Details
        </Link>
      </div>
    </div>
  );
}
