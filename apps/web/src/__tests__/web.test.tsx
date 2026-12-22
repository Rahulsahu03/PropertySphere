import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, expect, it } from 'vitest';
import { KpiCard, StatusBadge, ErrorState, EmptyState } from '../components/UiStates';
import { PropertyCard } from '../components/PropertyCard';

describe('PropertySphere UI Components', () => {
  it('renders KPI card and status badge', () => {
    render(
      <div>
        <KpiCard title="Occupancy Rate" value="88.5%" subtitle="22/25 units" />
        <StatusBadge status="ACTIVE" />
      </div>
    );
    expect(screen.getByText('Occupancy Rate')).toBeInTheDocument();
    expect(screen.getByText('88.5%')).toBeInTheDocument();
    expect(screen.getByText('ACTIVE')).toBeInTheDocument();
  });

  it('renders error and empty states', () => {
    render(
      <div>
        <ErrorState message="Database connection timed out" />
        <EmptyState title="No listings found" description="Adjust filters" />
      </div>
    );
    expect(screen.getByText('Database connection timed out')).toBeInTheDocument();
    expect(screen.getByText('No listings found')).toBeInTheDocument();
  });

  it('renders PropertyCard with formatted rent and specs', () => {
    render(
      <PropertyCard
        listing={{
          id: 'l-1',
          title: 'Harbor View — Unit 204',
          summary: 'Modern waterfront apartment',
          askingRentCents: 335000,
          featured: true,
          unit: {
            id: 'u-1',
            unitNumber: '204',
            bedrooms: 2,
            bathrooms: 2,
            areaSqFt: 1080,
            status: 'AVAILABLE',
            property: {
              id: 'p-1',
              title: 'Harbor View Residences',
              city: 'Seattle',
              state: 'WA',
              propertyType: 'APARTMENT',
              imageUrls: [],
            },
          },
        }}
      />
    );
    expect(screen.getByText('Harbor View — Unit 204')).toBeInTheDocument();
    expect(screen.getByText('$3,350.00/mo')).toBeInTheDocument();
    expect(screen.getByText('Seattle, WA')).toBeInTheDocument();
    expect(screen.getByText('Featured')).toBeInTheDocument();
  });
});
