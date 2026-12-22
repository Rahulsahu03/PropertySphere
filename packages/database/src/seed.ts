import bcrypt from 'bcryptjs';
import { prisma, UserRole, PropertyType, UnitStatus, ListingStatus, ApplicationStatus, LeaseStatus, RentScheduleStatus, PaymentStatus, DepositStatus, MaintenancePriority, MaintenanceStatus, DocumentType } from './index.js';

async function main() {
  if (process.env.NODE_ENV === 'production' || process.env.ENABLE_DEMO_SEED !== 'true') {
    console.log('Demo seeding is disabled (NODE_ENV=production or ENABLE_DEMO_SEED!=true). Skipping.');
    return;
  }

  console.log('Seeding PropertySphere database...');
  const passwordHash = await bcrypt.hash('DemoPass123!', 10);

  // 1. Users across all 6 roles (+ second owner for isolation tests)
  const usersData = [
    { email: 'owner@propertysphere.local', fullName: 'Eleanor Vance', role: UserRole.OWNER, phone: '+1-206-555-0101' },
    { email: 'owner2@propertysphere.local', fullName: 'Marcus Sterling', role: UserRole.OWNER, phone: '+1-512-555-0102' },
    { email: 'broker@propertysphere.local', fullName: 'Sophia Chen', role: UserRole.BROKER, phone: '+1-206-555-0103' },
    { email: 'prospect@propertysphere.local', fullName: 'Liam OConnor', role: UserRole.PROSPECTIVE_TENANT, phone: '+1-206-555-0104' },
    { email: 'tenant@propertysphere.local', fullName: 'Maya Patel', role: UserRole.ACTIVE_TENANT, phone: '+1-206-555-0105' },
    { email: 'facility@propertysphere.local', fullName: 'Carlos Mendez', role: UserRole.FACILITY_MANAGER, phone: '+1-206-555-0106' },
    { email: 'admin@propertysphere.local', fullName: 'Ava Lindqvist', role: UserRole.ADMIN, phone: '+1-206-555-0107' },
    { email: 'demo.owner@propertysphere.local', fullName: 'Rahul Sahu (Demo Owner)', role: UserRole.OWNER, phone: '+1-206-555-0111' },
    { email: 'demo.tenant@propertysphere.local', fullName: 'Priya Sharma (Demo Tenant)', role: UserRole.ACTIVE_TENANT, phone: '+1-206-555-0112' },
    { email: 'demo.broker@propertysphere.local', fullName: 'Arjun Mehta (Demo Broker)', role: UserRole.BROKER, phone: '+1-206-555-0113' },
  ];

  const users: Record<string, { id: string; email: string }> = {};
  for (const u of usersData) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { fullName: u.fullName, role: u.role, phone: u.phone },
      create: { ...u, passwordHash, isActive: true },
    });
    users[u.email] = user;
  }

  const owner1 = users['owner@propertysphere.local'];
  const owner2 = users['owner2@propertysphere.local'];
  const broker = users['broker@propertysphere.local'];
  const prospect = users['prospect@propertysphere.local'];
  const tenant = users['tenant@propertysphere.local'];
  const facility = users['facility@propertysphere.local'];
  const admin = users['admin@propertysphere.local'];

  // 2. 10 Properties
  const propertiesSpec = [
    {
      title: 'Harbor View Residences',
      description: 'Modern waterfront apartment community with rooftop lounge, EV charging, and 24/7 concierge.',
      propertyType: PropertyType.APARTMENT,
      addressLine1: '1200 Alaskan Way',
      city: 'Seattle',
      state: 'WA',
      postalCode: '98101',
      latitude: 47.6062,
      longitude: -122.3321,
      amenities: ['Rooftop Lounge', 'EV Charging', 'Gym', 'Concierge', 'Pet Friendly'],
      imageUrls: ['https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80'],
      estimatedValueCents: 485000000,
      ownerId: owner1.id,
      units: [
        { unitNumber: '101', floor: 1, bedrooms: 1, bathrooms: 1, areaSqFt: 720, monthlyRentCents: 245000, securityDepositCents: 245000, status: UnitStatus.OCCUPIED },
        { unitNumber: '204', floor: 2, bedrooms: 2, bathrooms: 2, areaSqFt: 1080, monthlyRentCents: 335000, securityDepositCents: 335000, status: UnitStatus.AVAILABLE },
        { unitNumber: '305', floor: 3, bedrooms: 2, bathrooms: 2, areaSqFt: 1120, monthlyRentCents: 350000, securityDepositCents: 350000, status: UnitStatus.AVAILABLE },
      ],
    },
    {
      title: 'Capitol Hill Lofts',
      description: 'Industrial-chic urban lofts near light rail, artisan cafes, and Volunteer Park.',
      propertyType: PropertyType.CONDO,
      addressLine1: '415 E Pike St',
      city: 'Seattle',
      state: 'WA',
      postalCode: '98122',
      latitude: 47.6142,
      longitude: -122.3260,
      amenities: ['Bike Storage', 'In-Unit Laundry', 'High Ceilings', 'Smart Locks'],
      imageUrls: ['https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80'],
      estimatedValueCents: 320000000,
      ownerId: owner1.id,
      units: [
        { unitNumber: 'A1', floor: 1, bedrooms: 1, bathrooms: 1, areaSqFt: 680, monthlyRentCents: 225000, securityDepositCents: 225000, status: UnitStatus.AVAILABLE },
        { unitNumber: 'B2', floor: 2, bedrooms: 2, bathrooms: 1.5, areaSqFt: 980, monthlyRentCents: 295000, securityDepositCents: 295000, status: UnitStatus.RESERVED },
        { unitNumber: 'C3', floor: 3, bedrooms: 3, bathrooms: 2, areaSqFt: 1350, monthlyRentCents: 410000, securityDepositCents: 410000, status: UnitStatus.AVAILABLE },
      ],
    },
    {
      title: 'Ballard Timber Townhomes',
      description: 'Sunlit cedar townhomes with private patios and walkable access to Ballard Locks.',
      propertyType: PropertyType.TOWNHOUSE,
      addressLine1: '5420 Ballard Ave NW',
      city: 'Seattle',
      state: 'WA',
      postalCode: '98107',
      latitude: 47.6665,
      longitude: -122.3845,
      amenities: ['Private Patio', 'Garage', 'Solar Ready', 'Washer/Dryer'],
      imageUrls: ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80'],
      estimatedValueCents: 290000000,
      ownerId: owner1.id,
      units: [
        { unitNumber: 'TH-1', floor: 1, bedrooms: 3, bathrooms: 2.5, areaSqFt: 1640, monthlyRentCents: 420000, securityDepositCents: 420000, status: UnitStatus.AVAILABLE },
        { unitNumber: 'TH-2', floor: 1, bedrooms: 3, bathrooms: 2.5, areaSqFt: 1640, monthlyRentCents: 425000, securityDepositCents: 425000, status: UnitStatus.MAINTENANCE },
      ],
    },
    {
      title: 'South Congress Courtyard',
      description: 'Boutique Austin residences with resort pool, coworking lounge, and shaded courtyards.',
      propertyType: PropertyType.APARTMENT,
      addressLine1: '1800 S Congress Ave',
      city: 'Austin',
      state: 'TX',
      postalCode: '78704',
      latitude: 30.2455,
      longitude: -97.7501,
      amenities: ['Pool', 'Coworking Lounge', 'Dog Park', 'Package Locker'],
      imageUrls: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80'],
      estimatedValueCents: 410000000,
      ownerId: owner1.id,
      units: [
        { unitNumber: '110', floor: 1, bedrooms: 1, bathrooms: 1, areaSqFt: 740, monthlyRentCents: 195000, securityDepositCents: 195000, status: UnitStatus.AVAILABLE },
        { unitNumber: '212', floor: 2, bedrooms: 2, bathrooms: 2, areaSqFt: 1100, monthlyRentCents: 265000, securityDepositCents: 265000, status: UnitStatus.AVAILABLE },
        { unitNumber: '315', floor: 3, bedrooms: 2, bathrooms: 2, areaSqFt: 1150, monthlyRentCents: 275000, securityDepositCents: 275000, status: UnitStatus.AVAILABLE },
      ],
    },
    {
      title: 'Zilker Park Modern House',
      description: 'Architectural single-family home steps from Barton Springs and Zilker Park.',
      propertyType: PropertyType.HOUSE,
      addressLine1: '2104 Kinney Ave',
      city: 'Austin',
      state: 'TX',
      postalCode: '78704',
      latitude: 30.2586,
      longitude: -97.7681,
      amenities: ['Private Yard', 'Smart Thermostat', 'Two-Car Garage'],
      imageUrls: ['https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80'],
      estimatedValueCents: 145000000,
      ownerId: owner2.id,
      units: [
        { unitNumber: 'MAIN', floor: 1, bedrooms: 4, bathrooms: 3, areaSqFt: 2400, monthlyRentCents: 520000, securityDepositCents: 520000, status: UnitStatus.AVAILABLE },
        { unitNumber: 'CASITA', floor: 1, bedrooms: 1, bathrooms: 1, areaSqFt: 520, monthlyRentCents: 165000, securityDepositCents: 165000, status: UnitStatus.AVAILABLE },
      ],
    },
    {
      title: 'LoDo Union Suites',
      description: 'Brick-and-timber residences in Lower Downtown Denver near Union Station.',
      propertyType: PropertyType.CONDO,
      addressLine1: '1650 Wazee St',
      city: 'Denver',
      state: 'CO',
      postalCode: '80202',
      latitude: 39.7527,
      longitude: -104.9995,
      amenities: ['Concierge', 'Ski Locker', 'Fitness Studio', 'Rooftop Deck'],
      imageUrls: ['https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80'],
      estimatedValueCents: 360000000,
      ownerId: owner1.id,
      units: [
        { unitNumber: '401', floor: 4, bedrooms: 1, bathrooms: 1, areaSqFt: 790, monthlyRentCents: 230000, securityDepositCents: 230000, status: UnitStatus.AVAILABLE },
        { unitNumber: '402', floor: 4, bedrooms: 2, bathrooms: 2, areaSqFt: 1180, monthlyRentCents: 315000, securityDepositCents: 315000, status: UnitStatus.AVAILABLE },
        { unitNumber: '501', floor: 5, bedrooms: 2, bathrooms: 2, areaSqFt: 1240, monthlyRentCents: 330000, securityDepositCents: 330000, status: UnitStatus.AVAILABLE },
      ],
    },
    {
      title: 'River North Atelier',
      description: 'Sleek Chicago high-rise apartments with floor-to-ceiling river views.',
      propertyType: PropertyType.APARTMENT,
      addressLine1: '330 N Wabash Ave',
      city: 'Chicago',
      state: 'IL',
      postalCode: '60611',
      latitude: 41.8886,
      longitude: -87.6267,
      amenities: ['Doorman', 'Indoor Pool', 'Co-working', 'Sky Lounge'],
      imageUrls: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80'],
      estimatedValueCents: 520000000,
      ownerId: owner2.id,
      units: [
        { unitNumber: '12A', floor: 12, bedrooms: 1, bathrooms: 1, areaSqFt: 760, monthlyRentCents: 255000, securityDepositCents: 255000, status: UnitStatus.AVAILABLE },
        { unitNumber: '14B', floor: 14, bedrooms: 2, bathrooms: 2, areaSqFt: 1140, monthlyRentCents: 345000, securityDepositCents: 345000, status: UnitStatus.AVAILABLE },
      ],
    },
    {
      title: 'Back Bay Brownstone',
      description: 'Restored historic Boston brownstone with modern kitchenettes and garden access.',
      propertyType: PropertyType.TOWNHOUSE,
      addressLine1: '245 Commonwealth Ave',
      city: 'Boston',
      state: 'MA',
      postalCode: '02116',
      latitude: 42.3514,
      longitude: -71.0815,
      amenities: ['Garden', 'Fireplace', 'Hardwood Floors', 'Laundry'],
      imageUrls: ['https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80'],
      estimatedValueCents: 440000000,
      ownerId: owner1.id,
      units: [
        { unitNumber: 'PARLOR', floor: 1, bedrooms: 2, bathrooms: 1.5, areaSqFt: 1050, monthlyRentCents: 375000, securityDepositCents: 375000, status: UnitStatus.AVAILABLE },
        { unitNumber: 'GARDEN', floor: 0, bedrooms: 1, bathrooms: 1, areaSqFt: 690, monthlyRentCents: 270000, securityDepositCents: 270000, status: UnitStatus.AVAILABLE },
        { unitNumber: 'PENTHOUSE', floor: 4, bedrooms: 3, bathrooms: 2, areaSqFt: 1480, monthlyRentCents: 495000, securityDepositCents: 495000, status: UnitStatus.AVAILABLE },
      ],
    },
    {
      title: 'Fremont Canal Commons',
      description: 'Mixed-use commercial & residential studios overlooking the Ship Canal.',
      propertyType: PropertyType.COMMERCIAL,
      addressLine1: '3501 Phinney Ave N',
      city: 'Seattle',
      state: 'WA',
      postalCode: '98103',
      latitude: 47.6512,
      longitude: -122.3541,
      amenities: ['Fiber Internet', 'Conference Room', 'Bike Racks'],
      imageUrls: ['https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80'],
      estimatedValueCents: 275000000,
      ownerId: owner1.id,
      units: [
        { unitNumber: 'SUITE-100', floor: 1, bedrooms: 0, bathrooms: 1, areaSqFt: 1200, monthlyRentCents: 360000, securityDepositCents: 360000, status: UnitStatus.AVAILABLE },
        { unitNumber: 'SUITE-200', floor: 2, bedrooms: 0, bathrooms: 1, areaSqFt: 950, monthlyRentCents: 285000, securityDepositCents: 285000, status: UnitStatus.AVAILABLE },
      ],
    },
    {
      title: 'Queen Anne Crest',
      description: 'Quiet hillside apartments with panoramic views of Puget Sound and Space Needle.',
      propertyType: PropertyType.APARTMENT,
      addressLine1: '710 W Highland Dr',
      city: 'Seattle',
      state: 'WA',
      postalCode: '98119',
      latitude: 47.6311,
      longitude: -122.3662,
      amenities: ['View Deck', 'Covered Parking', 'Storage Units'],
      imageUrls: ['https://images.unsplash.com/photo-1515263487990-61b07816b324?auto=format&fit=crop&w=1200&q=80'],
      estimatedValueCents: 310000000,
      ownerId: owner2.id,
      units: [
        { unitNumber: '1A', floor: 1, bedrooms: 1, bathrooms: 1, areaSqFt: 710, monthlyRentCents: 235000, securityDepositCents: 235000, status: UnitStatus.AVAILABLE },
        { unitNumber: '2B', floor: 2, bedrooms: 2, bathrooms: 2, areaSqFt: 1060, monthlyRentCents: 325000, securityDepositCents: 325000, status: UnitStatus.AVAILABLE },
      ],
    },
  ];

  // Clear existing domain records in safe order for idempotent re-seeding
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.document.deleteMany();
  await prisma.maintenanceTicket.deleteMany();
  await prisma.deposit.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.rentSchedule.deleteMany();
  await prisma.leaseOccupant.deleteMany();
  await prisma.lease.deleteMany();
  await prisma.application.deleteMany();
  await prisma.visit.deleteMany();
  await prisma.inquiry.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.listingHistory.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.unit.deleteMany();
  await prisma.facilityAssignment.deleteMany();
  await prisma.brokerAssignment.deleteMany();
  await prisma.propertyOwnership.deleteMany();
  await prisma.property.deleteMany();

  const createdUnits: Array<{ id: string; propertyId: string; unitNumber: string; monthlyRentCents: number; securityDepositCents: number; status: UnitStatus }> = [];
  const createdListings: Array<{ id: string; unitId: string; title: string }> = [];
  const createdProperties: Array<{ id: string; title: string }> = [];

  for (const spec of propertiesSpec) {
    const { units, ownerId, ...propFields } = spec;
    const property = await prisma.property.create({ data: propFields });
    createdProperties.push(property);

    await prisma.propertyOwnership.create({
      data: { propertyId: property.id, ownerId, ownershipShare: 100, isPrimary: true },
    });
    await prisma.brokerAssignment.create({
      data: { propertyId: property.id, brokerId: broker.id, commissionBps: 500, isActive: true },
    });
    await prisma.facilityAssignment.create({
      data: { propertyId: property.id, facilityManagerId: facility.id, isActive: true },
    });

    for (const u of units) {
      const unit = await prisma.unit.create({
        data: { ...u, propertyId: property.id },
      });
      createdUnits.push(unit);

      if (u.status === UnitStatus.AVAILABLE || u.status === UnitStatus.RESERVED) {
        const listing = await prisma.listing.create({
          data: {
            unitId: unit.id,
            title: `${property.title} — Unit ${u.unitNumber}`,
            summary: `${u.bedrooms} bed, ${u.bathrooms} bath (${u.areaSqFt} sq ft) in ${property.city}, ${property.state}. ${property.description}`,
            askingRentCents: u.monthlyRentCents,
            availableFrom: new Date(),
            status: ListingStatus.PUBLISHED,
            featured: createdListings.length < 4,
          },
        });
        createdListings.push(listing);
        await prisma.listingHistory.create({
          data: {
            listingId: listing.id,
            fromStatus: null,
            toStatus: ListingStatus.PUBLISHED,
            changedBy: ownerId,
            reason: 'Initial publication',
          },
        });
      }
    }
  }

  // 3. Favorites, Inquiries, Visits, Applications
  if (createdListings.length >= 3) {
    await prisma.favorite.create({ data: { userId: prospect.id, listingId: createdListings[0].id } });
    await prisma.favorite.create({ data: { userId: prospect.id, listingId: createdListings[1].id } });

    await prisma.inquiry.create({
      data: {
        listingId: createdListings[0].id,
        userId: prospect.id,
        message: 'Is covered EV parking included in the monthly rent?',
        response: 'EV charging stalls are available for $125/month.',
        respondedBy: broker.id,
        status: 'RESPONDED',
      },
    });
    await prisma.inquiry.create({
      data: {
        listingId: createdListings[1].id,
        userId: prospect.id,
        message: 'Are small dogs under 35 lbs allowed in this building?',
        status: 'OPEN',
      },
    });

    await prisma.visit.create({
      data: {
        listingId: createdListings[0].id,
        userId: prospect.id,
        scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        status: 'CONFIRMED',
        notes: 'Meet broker Sophia at the main lobby.',
      },
    });

    await prisma.application.create({
      data: {
        listingId: createdListings[0].id,
        applicantId: prospect.id,
        desiredMoveInDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        leaseTermMonths: 12,
        monthlyIncomeCents: 1150000,
        employmentInfo: 'Senior Product Designer at Pacific Cloud Labs',
        occupantsCount: 1,
        status: ApplicationStatus.UNDER_REVIEW,
      },
    });

    await prisma.application.create({
      data: {
        listingId: createdListings[2].id,
        applicantId: prospect.id,
        desiredMoveInDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
        leaseTermMonths: 12,
        monthlyIncomeCents: 1150000,
        employmentInfo: 'Senior Product Designer at Pacific Cloud Labs',
        occupantsCount: 2,
        status: ApplicationStatus.APPROVED,
        reviewedBy: owner1.id,
        decisionReason: 'Strong income-to-rent ratio and verified references.',
      },
    });
  }

  // 4. Active Lease & Expired Lease on Unit 101 (Harbor View)
  const occupiedUnit = createdUnits[0];
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);
  const sixMonthsAhead = new Date(now.getFullYear(), now.getMonth() + 6, 1);
  const twoYearsAgo = new Date(now.getFullYear() - 2, now.getMonth(), 1);
  const oneYearAgo = new Date(now.getFullYear() - 1, now.getMonth(), 1);

  await prisma.lease.create({
    data: {
      unitId: occupiedUnit.id,
      tenantId: tenant.id,
      startDate: twoYearsAgo,
      endDate: oneYearAgo,
      monthlyRentCents: 225000,
      securityDepositCents: 225000,
      status: LeaseStatus.EXPIRED,
      activatedAt: twoYearsAgo,
      deposit: {
        create: {
          amountHeldCents: 225000,
          refundedCents: 225000,
          status: DepositStatus.REFUNDED,
          settledAt: oneYearAgo,
        },
      },
    },
  });

  const activeLease = await prisma.lease.create({
    data: {
      unitId: occupiedUnit.id,
      tenantId: tenant.id,
      startDate: sixMonthsAgo,
      endDate: sixMonthsAhead,
      monthlyRentCents: occupiedUnit.monthlyRentCents,
      securityDepositCents: occupiedUnit.securityDepositCents,
      dueDayOfMonth: 1,
      status: LeaseStatus.ACTIVE,
      esignEnvelopeId: 'sandbox-env-seed-001',
      signedByTenantAt: sixMonthsAgo,
      signedByOwnerAt: sixMonthsAgo,
      activatedAt: sixMonthsAgo,
      occupants: {
        create: [{ fullName: 'Maya Patel', relationship: 'Primary Tenant', isPrimary: true }],
      },
      deposit: {
        create: {
          amountHeldCents: occupiedUnit.securityDepositCents,
          status: DepositStatus.HELD,
        },
      },
    },
  });

  // Rent Schedules & Payments for Active Lease
  for (let i = 0; i < 6; i++) {
    const pStart = new Date(sixMonthsAgo.getFullYear(), sixMonthsAgo.getMonth() + i, 1);
    const pEnd = new Date(sixMonthsAgo.getFullYear(), sixMonthsAgo.getMonth() + i + 1, 0);
    const isPaid = i < 4;
    const isOverdue = i === 4;
    const schedule = await prisma.rentSchedule.create({
      data: {
        leaseId: activeLease.id,
        periodStart: pStart,
        periodEnd: pEnd,
        dueDate: pStart,
        amountDueCents: occupiedUnit.monthlyRentCents,
        amountPaidCents: isPaid ? occupiedUnit.monthlyRentCents : 0,
        status: isPaid ? RentScheduleStatus.PAID : isOverdue ? RentScheduleStatus.OVERDUE : RentScheduleStatus.DUE,
      },
    });

    if (isPaid) {
      await prisma.payment.create({
        data: {
          leaseId: activeLease.id,
          rentScheduleId: schedule.id,
          payerId: tenant.id,
          amountCents: occupiedUnit.monthlyRentCents,
          paymentMethod: 'SANDBOX_ACH',
          status: PaymentStatus.SUCCEEDED,
          idempotencyKey: `seed-pay-${activeLease.id}-${i}`,
          providerReference: `sbx_ch_seed_${i}`,
          paidAt: pStart,
        },
      });
    }
  }

  // 5. Maintenance Tickets
  await prisma.maintenanceTicket.createMany({
    data: [
      {
        propertyId: createdProperties[0].id,
        unitId: occupiedUnit.id,
        reportedById: tenant.id,
        assignedToId: facility.id,
        title: 'Kitchen faucet slow drip',
        description: 'Hot water valve drips steadily when closed.',
        category: 'Plumbing',
        priority: MaintenancePriority.MEDIUM,
        status: MaintenanceStatus.IN_PROGRESS,
        estimatedCostCents: 18500,
      },
      {
        propertyId: createdProperties[2].id,
        unitId: createdUnits[7].id,
        reportedById: owner1.id,
        assignedToId: facility.id,
        title: 'HVAC annual filter and coil service',
        description: 'Scheduled preventative maintenance before next tenant move-in.',
        category: 'HVAC',
        priority: MaintenancePriority.LOW,
        status: MaintenanceStatus.ASSIGNED,
        estimatedCostCents: 32000,
      },
      {
        propertyId: createdProperties[0].id,
        reportedById: facility.id,
        assignedToId: facility.id,
        title: 'Lobby access keypad calibration',
        description: 'Replaced keypad battery and verified RFID reader.',
        category: 'Security',
        priority: MaintenancePriority.HIGH,
        status: MaintenanceStatus.RESOLVED,
        estimatedCostCents: 12000,
        actualCostCents: 11500,
        resolutionNotes: 'Battery replaced and firmware updated.',
        resolvedAt: new Date(),
      },
    ],
  });

  // 6. Documents, Notifications & Audit Logs
  await prisma.document.create({
    data: {
      uploadedById: owner1.id,
      propertyId: createdProperties[0].id,
      leaseId: activeLease.id,
      documentType: DocumentType.LEASE_CONTRACT,
      fileName: 'HarborView-Unit101-Signed-Lease.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 245760,
      storageKey: 'sandbox/leases/harborview-101-lease.pdf',
    },
  });

  await prisma.notification.createMany({
    data: [
      {
        userId: tenant.id,
        title: 'Rent Due Reminder',
        body: 'Your monthly rent for Harbor View Residences Unit 101 is due.',
        channel: 'IN_APP',
      },
      {
        userId: owner1.id,
        title: 'New Application Under Review',
        body: 'Liam OConnor submitted an application for Harbor View Residences Unit 204.',
        channel: 'IN_APP',
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: 'SYSTEM_SEED_COMPLETED',
      entityType: 'Platform',
      entityId: 'propertysphere',
      metadata: { propertiesCount: createdProperties.length, unitsCount: createdUnits.length },
    },
  });

  console.log(`Seed complete: ${createdProperties.length} properties, ${createdUnits.length} units, ${createdListings.length} listings.`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
