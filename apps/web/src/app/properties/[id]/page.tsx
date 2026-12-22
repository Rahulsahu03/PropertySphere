'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Heart, MapPin, BedDouble, Bath, Maximize2 } from 'lucide-react';
import { LoadingState, ErrorState } from '@/components/UiStates';
import { useAuth, useToast } from '@/components/Providers';
import { apiFetch, formatMoney } from '@/lib/api';

interface ListingDetail {
  id: string;
  title: string;
  summary: string;
  askingRentCents: number;
  unit: {
    id: string;
    unitNumber: string;
    bedrooms: number;
    bathrooms: number;
    areaSqFt: number;
    securityDepositCents: number;
    status: string;
    property: {
      title: string;
      addressLine1: string;
      city: string;
      state: string;
      postalCode: string;
      amenities: string[];
      imageUrls: string[];
      latitude: number;
      longitude: number;
    };
  };
}

export default function ListingDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { notify } = useToast();

  const [inquiryMsg, setInquiryMsg] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [employment, setEmployment] = useState('');
  const [incomeDollars, setIncomeDollars] = useState('9500');
  const [moveInDate, setMoveInDate] = useState('');

  const { data: listing, isLoading, error } = useQuery({
    queryKey: ['listing-detail', id],
    queryFn: () => apiFetch<ListingDetail>(`/listings/${id}`),
  });

  if (isLoading) return <LoadingState label="Loading listing details..." />;
  if (error || !listing) return <ErrorState message={error instanceof Error ? error.message : 'Listing not found'} />;

  const handleFavorite = async () => {
    try {
      await apiFetch(`/listings/${listing.id}/favorite`, { method: 'POST' });
      notify('Saved to favorites!', 'success');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Sign in to save favorites', 'error');
    }
  };

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/inquiries', {
        method: 'POST',
        body: JSON.stringify({ listingId: listing.id, message: inquiryMsg }),
      });
      setInquiryMsg('');
      notify('Inquiry sent to owner/broker!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to send inquiry', 'error');
    }
  };

  const handleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/visits', {
        method: 'POST',
        body: JSON.stringify({ listingId: listing.id, scheduledAt: new Date(visitDate).toISOString() }),
      });
      setVisitDate('');
      notify('Site visit requested!', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to schedule visit', 'error');
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/applications', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing.id,
          desiredMoveInDate: new Date(moveInDate).toISOString(),
          monthlyIncomeCents: Math.round(Number(incomeDollars) * 100),
          employmentInfo: employment,
          leaseTermMonths: 12,
        }),
      });
      notify('Application submitted! Awaiting review.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Application failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-0 overflow-hidden">
            <img
              src={listing.unit.property.imageUrls?.[0] ?? 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80'}
              alt={listing.title}
              className="h-72 w-full object-cover"
            />
            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-navy-800">{listing.title}</h1>
                  <p className="flex items-center gap-1 text-sm text-slate-500 mt-1">
                    <MapPin className="h-4 w-4 text-teal-600" />
                    {listing.unit.property.addressLine1}, {listing.unit.property.city}, {listing.unit.property.state} {listing.unit.property.postalCode}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-teal-700">{formatMoney(listing.askingRentCents)}/mo</div>
                  <div className="text-xs text-slate-500">Deposit: {formatMoney(listing.unit.securityDepositCents)}</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 border-y border-slate-100 py-3 text-sm text-slate-700">
                <span className="flex items-center gap-1.5"><BedDouble className="h-4 w-4 text-teal-600" /> {listing.unit.bedrooms} Bedrooms</span>
                <span className="flex items-center gap-1.5"><Bath className="h-4 w-4 text-teal-600" /> {listing.unit.bathrooms} Bathrooms</span>
                <span className="flex items-center gap-1.5"><Maximize2 className="h-4 w-4 text-teal-600" /> {listing.unit.areaSqFt} sq ft</span>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{listing.summary}</p>

              <div className="flex flex-wrap gap-2">
                {listing.unit.property.amenities.map((a) => (
                  <span key={a} className="rounded-full bg-navy-50 px-3 py-1 text-xs font-medium text-navy-700">
                    {a}
                  </span>
                ))}
              </div>

              {user && (
                <button onClick={handleFavorite} className="btn-outline">
                  <Heart className="h-4 w-4 mr-2 text-rose-500" /> Save to Favorites
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Action Sidebar */}
        {(!user || user.role === 'PROSPECTIVE_TENANT' || user.role === 'ACTIVE_TENANT' || user.role === 'ADMIN') ? (
          <div className="space-y-4">
          <form onSubmit={handleInquiry} className="card space-y-3">
            <h2 className="font-bold text-navy-800">Send Inquiry</h2>
            <textarea
              required
              value={inquiryMsg}
              onChange={(e) => setInquiryMsg(e.target.value)}
              placeholder="Ask about parking, utilities, or pet policy..."
              className="input-field min-h-[80px]"
            />
            <button type="submit" className="btn-navy w-full">Send Inquiry</button>
          </form>

          <form onSubmit={handleVisit} className="card space-y-3">
            <h2 className="font-bold text-navy-800">Schedule Site Visit</h2>
            <input
              type="datetime-local"
              required
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="input-field"
            />
            <button type="submit" className="btn-outline w-full">Request Tour</button>
          </form>

          <form onSubmit={handleApply} className="card space-y-3">
            <h2 className="font-bold text-navy-800">Submit Rental Application</h2>
            <p className="text-xs text-slate-500">Submitting an application does not confirm tenancy until owner approval & signed lease activation.</p>
            <input
              type="date"
              required
              value={moveInDate}
              onChange={(e) => setMoveInDate(e.target.value)}
              className="input-field"
            />
            <input
              type="number"
              required
              value={incomeDollars}
              onChange={(e) => setIncomeDollars(e.target.value)}
              placeholder="Monthly Income ($)"
              className="input-field"
            />
            <input
              required
              value={employment}
              onChange={(e) => setEmployment(e.target.value)}
              placeholder="Employer & Role"
              className="input-field"
            />
            <button type="submit" className="btn-primary w-full">Apply Now</button>
          </form>
        </div>
        ) : (
          <div className="card h-fit space-y-2">
            <h2 className="font-bold text-navy-800">Listing Preview ({user.role})</h2>
            <p className="text-sm text-slate-600">
              Inquiries, site visit requests, and rental applications are available for Prospective Tenant accounts.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
