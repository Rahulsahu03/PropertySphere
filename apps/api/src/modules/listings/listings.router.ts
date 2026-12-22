import { Router } from 'express';
import { prisma, ListingStatus } from '@propertysphere/database';
import { createListingSchema } from '@propertysphere/shared';
import { callAnalyticsService } from '../../integrations/analyticsClient.js';
import { AppError, sendSuccess } from '../../lib/errors.js';
import { authenticate, optionalAuth, requirePermission } from '../../middleware/auth.js';
import { assertPropertyStakeholder } from '../../middleware/ownership.js';
import { validateBody } from '../../middleware/validate.js';

export const listingsRouter = Router();

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

listingsRouter.get('/', optionalAuth, async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 20)));
    const city = typeof req.query.city === 'string' && req.query.city ? req.query.city : undefined;
    const propertyType = typeof req.query.propertyType === 'string' && req.query.propertyType ? req.query.propertyType : undefined;
    const q = typeof req.query.q === 'string' && req.query.q ? req.query.q : undefined;
    const minRentCents = req.query.minRentCents ? Number(req.query.minRentCents) : undefined;
    const maxRentCents = req.query.maxRentCents ? Number(req.query.maxRentCents) : undefined;
    const bedrooms = req.query.bedrooms ? Number(req.query.bedrooms) : undefined;
    const statusParam = typeof req.query.status === 'string' ? (req.query.status as ListingStatus) : ListingStatus.PUBLISHED;

    const where: Record<string, unknown> = {
      status: statusParam,
      ...(minRentCents !== undefined || maxRentCents !== undefined
        ? {
            askingRentCents: {
              ...(minRentCents !== undefined ? { gte: minRentCents } : {}),
              ...(maxRentCents !== undefined ? { lte: maxRentCents } : {}),
            },
          }
        : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { summary: { contains: q, mode: 'insensitive' } },
              { unit: { property: { city: { contains: q, mode: 'insensitive' } } } },
            ],
          }
        : {}),
      unit: {
        ...(bedrooms !== undefined ? { bedrooms: { gte: bedrooms } } : {}),
        property: {
          ...(city ? { city: { contains: city, mode: 'insensitive' } } : {}),
          ...(propertyType ? { propertyType } : {}),
        },
      },
    };

    const [items, total] = await Promise.all([
      prisma.listing.findMany({
        where,
        include: {
          unit: {
            include: {
              property: true,
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.listing.count({ where }),
    ]);

    return sendSuccess(res, items, 200, { page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    return next(err);
  }
});

listingsRouter.get('/geospatial', async (req, res, next) => {
  try {
    const lat = Number(req.query.lat ?? 47.6062);
    const lng = Number(req.query.lng ?? -122.3321);
    const radiusKm = Number(req.query.radiusKm ?? 50);
    const city = typeof req.query.city === 'string' && req.query.city ? req.query.city : undefined;
    const propertyType = typeof req.query.propertyType === 'string' && req.query.propertyType ? req.query.propertyType : undefined;
    const maxRentCents = req.query.maxRentCents ? Number(req.query.maxRentCents) : undefined;
    const page = Math.max(1, Number(req.query.page ?? 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20)));

    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      throw new AppError(400, 'INVALID_COORDINATES', 'Latitude must be [-90, 90] and longitude [-180, 180].');
    }

    const listings = await prisma.listing.findMany({
      where: { status: ListingStatus.PUBLISHED },
      include: { unit: { include: { property: true } } },
    });

    const candidates = listings.map((l) => ({
      id: l.id,
      title: l.title,
      city: l.unit.property.city,
      state: l.unit.property.state,
      property_type: l.unit.property.propertyType,
      latitude: l.unit.property.latitude,
      longitude: l.unit.property.longitude,
      asking_rent_cents: l.askingRentCents,
      bedrooms: l.unit.bedrooms,
      bathrooms: l.unit.bathrooms,
      area_sq_ft: l.unit.areaSqFt,
      image_url: l.unit.property.imageUrls[0] ?? null,
    }));

    const upstream = await callAnalyticsService<{
      items: unknown[];
      total: number;
      area_analytics: unknown;
    }>('/api/v1/geospatial/search', {
      latitude: lat,
      longitude: lng,
      radius_km: radiusKm,
      city,
      property_type: propertyType,
      max_rent_cents: maxRentCents,
      page,
      limit,
      candidates,
    });

    if (upstream.ok && upstream.data) {
      return sendSuccess(res, { ...upstream.data, source: 'fastapi-geospatial' });
    }

    // Graceful fallback if FastAPI is unreachable
    const filtered = candidates
      .map((c) => ({ ...c, distance_km: Number(haversineKm(lat, lng, c.latitude, c.longitude).toFixed(2)) }))
      .filter((c) => c.distance_km <= radiusKm)
      .filter((c) => !city || c.city.toLowerCase().includes(city.toLowerCase()))
      .filter((c) => !propertyType || c.property_type === propertyType)
      .filter((c) => !maxRentCents || c.asking_rent_cents <= maxRentCents)
      .sort((a, b) => a.distance_km - b.distance_km);

    const start = (page - 1) * limit;
    return sendSuccess(res, {
      items: filtered.slice(start, start + limit),
      total: filtered.length,
      source: 'node-fallback',
    });
  } catch (err) {
    return next(err);
  }
});

listingsRouter.get('/favorites/mine', authenticate, async (req, res, next) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user!.id },
      include: { listing: { include: { unit: { include: { property: true } } } } },
    });
    return sendSuccess(res, favorites);
  } catch (err) {
    return next(err);
  }
});

listingsRouter.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: String(req.params.id) },
      include: {
        unit: { include: { property: true } },
        history: { orderBy: { changedAt: 'desc' } },
      },
    });
    if (!listing) throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');
    return sendSuccess(res, listing);
  } catch (err) {
    return next(err);
  }
});

listingsRouter.post('/', authenticate, requirePermission('listing:create'), validateBody(createListingSchema), async (req, res, next) => {
  try {
    const unit = await prisma.unit.findUnique({ where: { id: req.body.unitId } });
    if (!unit) throw new AppError(404, 'UNIT_NOT_FOUND', 'Unit not found.');
    await assertPropertyStakeholder(req.user!, unit.propertyId);

    const listing = await prisma.$transaction(async (tx) => {
      const created = await tx.listing.create({
        data: {
          ...req.body,
          availableFrom: new Date(req.body.availableFrom),
        },
      });
      await tx.listingHistory.create({
        data: {
          listingId: created.id,
          fromStatus: null,
          toStatus: created.status,
          changedBy: req.user!.id,
          reason: 'Listing created',
        },
      });
      return created;
    });

    return sendSuccess(res, listing, 201);
  } catch (err) {
    return next(err);
  }
});

listingsRouter.patch('/:id/status', authenticate, requirePermission('listing:manage:assigned'), async (req, res, next) => {
  try {
    const listing = await prisma.listing.findUnique({
      where: { id: String(req.params.id) },
      include: { unit: true },
    });
    if (!listing) throw new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');
    await assertPropertyStakeholder(req.user!, listing.unit.propertyId);

    const toStatus = req.body.status as ListingStatus;
    const updated = await prisma.$transaction(async (tx) => {
      const nextListing = await tx.listing.update({
        where: { id: listing.id },
        data: { status: toStatus },
      });
      await tx.listingHistory.create({
        data: {
          listingId: listing.id,
          fromStatus: listing.status,
          toStatus,
          changedBy: req.user!.id,
          reason: req.body.reason ?? 'Status updated',
        },
      });
      return nextListing;
    });
    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
});

listingsRouter.post('/:id/favorite', authenticate, async (req, res, next) => {
  try {
    const fav = await prisma.favorite.upsert({
      where: { userId_listingId: { userId: req.user!.id, listingId: String(req.params.id) } },
      update: {},
      create: { userId: req.user!.id, listingId: String(req.params.id) },
    });
    return sendSuccess(res, fav, 201);
  } catch (err) {
    return next(err);
  }
});

listingsRouter.delete('/:id/favorite', authenticate, async (req, res, next) => {
  try {
    await prisma.favorite.deleteMany({
      where: { userId: req.user!.id, listingId: String(req.params.id) },
    });
    return sendSuccess(res, { removed: true });
  } catch (err) {
    return next(err);
  }
});
