import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import { and, desc, eq, ne, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  appSettings,
  complaints,
  joinRequests,
  notifications,
  profiles,
  tripParticipants,
  trips,
  walletTransactions,
} from '../db/schema.ts';
import {
  type AuthRequest,
  optionalAuth,
  requireAdmin,
  requireAuth,
  toSafeProfile,
} from '../middleware/auth.ts';
import {
  hashSecret,
  isInitialAdminEmail,
  safeTimingEqual,
  signSessionToken,
  verifySecret,
} from './security.ts';
import { ensureDemoData } from './seedDemo.ts';

export const apiRouter = Router();

function sendError(res: Response, status: number, message: string, error?: unknown) {
  if (error) {
    console.error(`[API Error ${status}] ${message}:`, error);
  }
  res.status(status).json({ error: message });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function parseId(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

// ==========================================
// AUTHENTICATION & PROFILE ROUTES
// ==========================================

apiRouter.post('/auth/register', async (req, res) => {
  try {
    const fullName = String(req.body?.fullName ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const confirmPassword = String(req.body?.confirmPassword ?? '');

    if (fullName.length < 2) {
      return sendError(res, 400, 'Full name must be at least 2 characters.');
    }
    if (!isValidEmail(email)) {
      return sendError(res, 400, 'Please enter a valid email address.');
    }
    if (password.length < 6) {
      return sendError(res, 400, 'Password must be at least 6 characters long.');
    }
    if (password !== confirmPassword) {
      return sendError(res, 400, 'Password and confirm password do not match.');
    }

    const existing = await db.select().from(profiles).where(eq(profiles.email, email));
    if (existing[0]) {
      return sendError(res, 409, 'An account with this email already exists.');
    }

    const uid = `local_${crypto.randomUUID()}`;
    const passwordHash = hashSecret(password);
    const role = isInitialAdminEmail(email) ? 'admin' : 'user';

    const inserted = await db
      .insert(profiles)
      .values({
        uid,
        fullName,
        email,
        passwordHash,
        role,
        demoWalletBalance: 2500,
        verificationStatus: 'verified_prototype',
      })
      .returning();

    const user = inserted[0];

    await db.insert(walletTransactions).values({
      userId: user.id,
      type: 'credit',
      amount: 2500,
      description: 'Welcome demo balance (Academic prototype only)',
      isDemoOnly: true,
    });

    await db.insert(notifications).values({
      userId: user.id,
      title: 'Welcome to DUO',
      message: "Account created! Don't Travel Alone. Share the Journey.",
      type: 'info',
    });

    const token = signSessionToken({ profileId: user.id, uid: user.uid, email: user.email });
    res.status(201).json({ token, user: toSafeProfile(user) });
  } catch (error) {
    sendError(res, 500, 'Registration failed. Please try again.', error);
  }
});

apiRouter.post('/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!isValidEmail(email) || !password) {
      return sendError(res, 400, 'Please provide both email and password.');
    }

    const rows = await db.select().from(profiles).where(eq(profiles.email, email));
    const user = rows[0];

    if (!user || !user.passwordHash) {
      return sendError(
        res,
        401,
        'Invalid email or password. If you registered with Google, please use Google Sign-In.',
      );
    }

    if (!verifySecret(password, user.passwordHash)) {
      return sendError(res, 401, 'Invalid email or password.');
    }

    if (user.isSuspended) {
      return sendError(res, 403, 'This account has been suspended by an administrator.');
    }

    const token = signSessionToken({ profileId: user.id, uid: user.uid, email: user.email });
    res.json({ token, user: toSafeProfile(user) });
  } catch (error) {
    sendError(res, 500, 'Login failed. Please try again.', error);
  }
});

apiRouter.get('/auth/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = req.profile!;
    const unreadRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.userId, profile.id), eq(notifications.isRead, false)));

    res.json({
      user: profile,
      unreadNotifications: unreadRows[0]?.count ?? 0,
    });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch account details.', error);
  }
});

apiRouter.patch('/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = req.profile!;
    const fullName = String(req.body?.fullName ?? profile.fullName).trim();
    const phone = String(req.body?.phone ?? profile.phone).trim();
    const emergencyContactName = String(
      req.body?.emergencyContactName ?? profile.emergencyContactName,
    ).trim();
    const emergencyContactPhone = String(
      req.body?.emergencyContactPhone ?? profile.emergencyContactPhone,
    ).trim();

    if (fullName.length < 2) {
      return sendError(res, 400, 'Full name must be at least 2 characters.');
    }

    const updated = await db
      .update(profiles)
      .set({
        fullName,
        phone,
        emergencyContactName,
        emergencyContactPhone,
        updatedAt: new Date(),
      })
      .where(eq(profiles.id, profile.id))
      .returning();

    res.json({ user: toSafeProfile(updated[0]) });
  } catch (error) {
    sendError(res, 500, 'Failed to update profile.', error);
  }
});

// Admin role verification / first-run passcode setup (no hardcoded secrets)
apiRouter.get('/admin/status', requireAuth, async (req: AuthRequest, res) => {
  try {
    const envPasscode = process.env['ADMIN_PASSCODE']?.trim();
    const stored = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, 'admin_passcode_hash'));
    res.json({
      isAdmin: req.profile!.role === 'admin',
      requiresSetup: !envPasscode && !stored[0],
    });
  } catch (error) {
    sendError(res, 500, 'Failed to check admin configuration.', error);
  }
});

apiRouter.post('/admin/claim', requireAuth, async (req: AuthRequest, res) => {
  try {
    const passcode = String(req.body?.passcode ?? '').trim();
    if (passcode.length < 6) {
      return sendError(res, 400, 'Passcode must be at least 6 characters.');
    }

    const envPasscode = process.env['ADMIN_PASSCODE']?.trim();
    if (envPasscode) {
      if (!safeTimingEqual(passcode, envPasscode)) {
        return sendError(res, 403, 'Invalid admin passcode.');
      }
    } else {
      const stored = await db
        .select()
        .from(appSettings)
        .where(eq(appSettings.key, 'admin_passcode_hash'));
      if (!stored[0]) {
        const hashed = hashSecret(passcode);
        await db.insert(appSettings).values({
          key: 'admin_passcode_hash',
          value: hashed,
        });
      } else if (!verifySecret(passcode, stored[0].value)) {
        return sendError(res, 403, 'Invalid admin passcode.');
      }
    }

    const updated = await db
      .update(profiles)
      .set({ role: 'admin', updatedAt: new Date() })
      .where(eq(profiles.id, req.profile!.id))
      .returning();

    res.json({ user: toSafeProfile(updated[0]) });
  } catch (error) {
    sendError(res, 500, 'Failed to verify admin access.', error);
  }
});

// ==========================================
// DASHBOARD ROUTE
// ==========================================

apiRouter.get('/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureDemoData();
    const userId = req.profile!.id;

    const [
      totalTripsRow,
      availableTripsRow,
      myCreatedRow,
      incomingPendingRow,
      sentRequestsRow,
      acceptedRequestsRow,
      recentNotifs,
      latestTrips,
    ] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(trips),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(trips)
        .where(and(eq(trips.status, 'active'), sql`${trips.availableSeats} > 0`)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(trips)
        .where(eq(trips.creatorId, userId)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(joinRequests)
        .innerJoin(trips, eq(joinRequests.tripId, trips.id))
        .where(and(eq(trips.creatorId, userId), eq(joinRequests.status, 'pending'))),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(joinRequests)
        .where(eq(joinRequests.passengerId, userId)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(joinRequests)
        .where(and(eq(joinRequests.passengerId, userId), eq(joinRequests.status, 'accepted'))),
      db
        .select()
        .from(notifications)
        .where(eq(notifications.userId, userId))
        .orderBy(desc(notifications.createdAt))
        .limit(8),
      db
        .select({
          id: trips.id,
          pickupLocation: trips.pickupLocation,
          destination: trips.destination,
          travelDate: trips.travelDate,
          departureTime: trips.departureTime,
          vehicleType: trips.vehicleType,
          availableSeats: trips.availableSeats,
          estimatedTotalCost: trips.estimatedTotalCost,
          isDemo: trips.isDemo,
          creatorName: profiles.fullName,
        })
        .from(trips)
        .innerJoin(profiles, eq(trips.creatorId, profiles.id))
        .where(and(eq(trips.status, 'active'), sql`${trips.availableSeats} > 0`))
        .orderBy(desc(trips.createdAt))
        .limit(4),
    ]);

    res.json({
      stats: {
        totalTrips: totalTripsRow[0]?.count ?? 0,
        availableTrips: availableTripsRow[0]?.count ?? 0,
        myCreatedTrips: myCreatedRow[0]?.count ?? 0,
        incomingPendingRequests: incomingPendingRow[0]?.count ?? 0,
        joinRequests: sentRequestsRow[0]?.count ?? 0,
        acceptedRequests: acceptedRequestsRow[0]?.count ?? 0,
      },
      recentActivity: recentNotifs,
      featuredTrips: latestTrips,
    });
  } catch (error) {
    sendError(res, 500, 'Failed to load dashboard data.', error);
  }
});

// ==========================================
// TRIPS & SEARCH ROUTES
// ==========================================

apiRouter.get('/trips', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureDemoData();

    const pickupQuery = String(req.query['pickup'] ?? '').trim().toLowerCase();
    const destQuery = String(req.query['destination'] ?? '').trim().toLowerCase();
    const vehicleType = String(req.query['vehicleType'] ?? 'All').trim();
    const dateFilter = String(req.query['date'] ?? '').trim();
    const includeUnavailable = req.query['includeUnavailable'] === 'true';

    const rows = await db
      .select({
        id: trips.id,
        creatorId: trips.creatorId,
        pickupLocation: trips.pickupLocation,
        destination: trips.destination,
        intermediateStops: trips.intermediateStops,
        travelDate: trips.travelDate,
        departureTime: trips.departureTime,
        vehicleType: trips.vehicleType,
        totalSeats: trips.totalSeats,
        availableSeats: trips.availableSeats,
        estimatedTotalCost: trips.estimatedTotalCost,
        notes: trips.notes,
        status: trips.status,
        creatorCompleted: trips.creatorCompleted,
        isDemo: trips.isDemo,
        createdAt: trips.createdAt,
        creatorName: profiles.fullName,
        creatorVerification: profiles.verificationStatus,
      })
      .from(trips)
      .innerJoin(profiles, eq(trips.creatorId, profiles.id))
      .orderBy(trips.travelDate, trips.departureTime);

    let myRequestsMap = new Map<number, string>();
    if (req.profile) {
      const userReqs = await db
        .select({ tripId: joinRequests.tripId, status: joinRequests.status })
        .from(joinRequests)
        .where(eq(joinRequests.passengerId, req.profile.id));
      for (const r of userReqs) {
        myRequestsMap.set(r.tripId, r.status);
      }
    }

    const matched = rows
      .filter((trip) => {
        if (!includeUnavailable && (trip.status !== 'active' || trip.availableSeats <= 0)) {
          return false;
        }
        if (vehicleType && vehicleType !== 'All' && trip.vehicleType !== vehicleType) {
          return false;
        }
        if (dateFilter && trip.travelDate !== dateFilter) {
          return false;
        }
        return true;
      })
      .map((trip) => {
        const stops = Array.isArray(trip.intermediateStops) ? trip.intermediateStops : [];
        const routeChain = [trip.pickupLocation, ...stops, trip.destination].map((s) =>
          s.toLowerCase().trim(),
        );

        let isMatch = true;
        let matchType: 'exact' | 'partial' | 'all' = 'all';

        if (pickupQuery && destQuery) {
          const pickupIndices = routeChain
            .map((loc, idx) => (loc.includes(pickupQuery) ? idx : -1))
            .filter((idx) => idx !== -1);
          const destIndices = routeChain
            .map((loc, idx) => (loc.includes(destQuery) ? idx : -1))
            .filter((idx) => idx !== -1);

          const validPair = pickupIndices.some((pi) => destIndices.some((di) => pi < di));
          if (!validPair) {
            isMatch = false;
          } else {
            const isExact =
              routeChain[0].includes(pickupQuery) &&
              routeChain[routeChain.length - 1].includes(destQuery);
            matchType = isExact ? 'exact' : 'partial';
          }
        } else if (pickupQuery) {
          const pickupIdx = routeChain.slice(0, -1).findIndex((loc) => loc.includes(pickupQuery));
          if (pickupIdx === -1) {
            isMatch = false;
          } else {
            matchType = pickupIdx === 0 ? 'exact' : 'partial';
          }
        } else if (destQuery) {
          const destSubIdx = routeChain.slice(1).findIndex((loc) => loc.includes(destQuery));
          if (destSubIdx === -1) {
            isMatch = false;
          } else {
            matchType = destSubIdx === routeChain.length - 2 ? 'exact' : 'partial';
          }
        }

        if (!isMatch) return null;

        const maxPeople = trip.totalSeats + 1;
        const estimatedSharePerPerson = Math.round(trip.estimatedTotalCost / Math.max(1, maxPeople));

        return {
          ...trip,
          intermediateStops: stops,
          matchType,
          estimatedSharePerPerson,
          myRequestStatus: myRequestsMap.get(trip.id) ?? null,
          isOwner: req.profile ? trip.creatorId === req.profile.id : false,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    res.json({ trips: matched });
  } catch (error) {
    sendError(res, 500, 'Failed to search trips.', error);
  }
});

apiRouter.post('/trips', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = req.profile!;
    const pickupLocation = String(req.body?.pickupLocation ?? '').trim();
    const destination = String(req.body?.destination ?? '').trim();
    const rawStops = Array.isArray(req.body?.intermediateStops) ? req.body.intermediateStops : [];
    const intermediateStops = rawStops
      .map((s: unknown) => String(s).trim())
      .filter((s: string) => s.length > 0);
    const travelDate = String(req.body?.travelDate ?? '').trim();
    const departureTime = String(req.body?.departureTime ?? '').trim();
    const vehicleType = String(req.body?.vehicleType ?? '').trim();
    const availableSeats = Number(req.body?.availableSeats);
    const estimatedTotalCost = Number(req.body?.estimatedTotalCost);
    const notes = String(req.body?.notes ?? '').trim();

    if (pickupLocation.length < 2 || destination.length < 2) {
      return sendError(res, 400, 'Pickup location and destination are required.');
    }
    if (pickupLocation.toLowerCase() === destination.toLowerCase()) {
      return sendError(res, 400, 'Pickup location and destination cannot be the same.');
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) {
      return sendError(res, 400, 'Please provide a valid travel date.');
    }
    if (!/^\d{2}:\d{2}$/.test(departureTime)) {
      return sendError(res, 400, 'Please provide a valid departure time.');
    }
    if (vehicleType !== 'Bike' && vehicleType !== 'Car') {
      return sendError(res, 400, 'Vehicle type must be Bike or Car.');
    }
    const maxAllowedSeats = vehicleType === 'Bike' ? 1 : 6;
    if (!Number.isInteger(availableSeats) || availableSeats < 1 || availableSeats > maxAllowedSeats) {
      return sendError(
        res,
        400,
        vehicleType === 'Bike'
          ? 'Bike trips can offer 1 pillion seat.'
          : 'Car trips must offer between 1 and 6 seats.',
      );
    }
    if (!Number.isFinite(estimatedTotalCost) || estimatedTotalCost < 0 || estimatedTotalCost > 100000) {
      return sendError(res, 400, 'Estimated total travel cost must be between ₹0 and ₹1,00,000.');
    }

    const created = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(trips)
        .values({
          creatorId: profile.id,
          pickupLocation,
          destination,
          intermediateStops,
          travelDate,
          departureTime,
          vehicleType,
          totalSeats: availableSeats,
          availableSeats,
          estimatedTotalCost: Math.round(estimatedTotalCost),
          notes,
          status: 'active',
        })
        .returning();

      const trip = inserted[0];

      await tx.insert(tripParticipants).values({
        tripId: trip.id,
        userId: profile.id,
        role: 'driver',
      });

      await tx.insert(notifications).values({
        userId: profile.id,
        title: 'Trip Published',
        message: `Your ${vehicleType} trip from ${pickupLocation} to ${destination} on ${travelDate} is now live.`,
        type: 'info',
      });

      return trip;
    });

    res.status(201).json({ trip: created });
  } catch (error) {
    sendError(res, 500, 'Failed to create trip.', error);
  }
});

apiRouter.patch('/trips/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const tripId = parseId(req.params['id'] ?? '');
    if (!tripId) return sendError(res, 400, 'Invalid trip ID.');

    const existingRows = await db.select().from(trips).where(eq(trips.id, tripId));
    const existing = existingRows[0];
    if (!existing) return sendError(res, 404, 'Trip not found.');
    if (existing.creatorId !== req.profile!.id) {
      return sendError(res, 403, 'Only the trip creator can edit this trip.');
    }
    if (existing.status !== 'active') {
      return sendError(res, 400, 'Only active trips can be edited.');
    }

    const pickupLocation = String(req.body?.pickupLocation ?? existing.pickupLocation).trim();
    const destination = String(req.body?.destination ?? existing.destination).trim();
    const intermediateStops = Array.isArray(req.body?.intermediateStops)
      ? req.body.intermediateStops.map((s: unknown) => String(s).trim()).filter(Boolean)
      : existing.intermediateStops;
    const travelDate = String(req.body?.travelDate ?? existing.travelDate).trim();
    const departureTime = String(req.body?.departureTime ?? existing.departureTime).trim();
    const estimatedTotalCost = Number(
      req.body?.estimatedTotalCost ?? existing.estimatedTotalCost,
    );
    const notes = String(req.body?.notes ?? existing.notes).trim();

    const bookedSeats = existing.totalSeats - existing.availableSeats;
    const requestedTotalSeats =
      req.body?.totalSeats !== undefined ? Number(req.body.totalSeats) : existing.totalSeats;
    const maxSeats = existing.vehicleType === 'Bike' ? 1 : 6;

    if (
      !Number.isInteger(requestedTotalSeats) ||
      requestedTotalSeats < Math.max(1, bookedSeats) ||
      requestedTotalSeats > maxSeats
    ) {
      return sendError(
        res,
        400,
        `Total seats must be between ${Math.max(1, bookedSeats)} and ${maxSeats}.`,
      );
    }
    if (pickupLocation.length < 2 || destination.length < 2) {
      return sendError(res, 400, 'Pickup and destination are required.');
    }
    if (!Number.isFinite(estimatedTotalCost) || estimatedTotalCost < 0) {
      return sendError(res, 400, 'Estimated cost must be zero or positive.');
    }

    const updated = await db
      .update(trips)
      .set({
        pickupLocation,
        destination,
        intermediateStops,
        travelDate,
        departureTime,
        totalSeats: requestedTotalSeats,
        availableSeats: requestedTotalSeats - bookedSeats,
        estimatedTotalCost: Math.round(estimatedTotalCost),
        notes,
        updatedAt: new Date(),
      })
      .where(eq(trips.id, tripId))
      .returning();

    res.json({ trip: updated[0] });
  } catch (error) {
    sendError(res, 500, 'Failed to update trip.', error);
  }
});

apiRouter.post('/trips/:id/cancel', requireAuth, async (req: AuthRequest, res) => {
  try {
    const tripId = parseId(req.params['id'] ?? '');
    if (!tripId) return sendError(res, 400, 'Invalid trip ID.');

    const existingRows = await db.select().from(trips).where(eq(trips.id, tripId));
    const existing = existingRows[0];
    if (!existing) return sendError(res, 404, 'Trip not found.');
    if (existing.creatorId !== req.profile!.id && req.profile!.role !== 'admin') {
      return sendError(res, 403, 'Not authorized to cancel this trip.');
    }
    if (existing.status !== 'active') {
      return sendError(res, 400, 'Only active trips can be cancelled.');
    }

    await db.transaction(async (tx) => {
      await tx
        .update(trips)
        .set({ status: 'cancelled', updatedAt: new Date() })
        .where(eq(trips.id, tripId));

      await tx
        .update(joinRequests)
        .set({ status: 'cancelled', updatedAt: new Date() })
        .where(and(eq(joinRequests.tripId, tripId), eq(joinRequests.status, 'pending')));

      const participants = await tx
        .select({ userId: tripParticipants.userId })
        .from(tripParticipants)
        .where(and(eq(tripParticipants.tripId, tripId), ne(tripParticipants.userId, existing.creatorId)));

      for (const p of participants) {
        await tx.insert(notifications).values({
          userId: p.userId,
          title: 'Trip Cancelled',
          message: `The trip from ${existing.pickupLocation} to ${existing.destination} on ${existing.travelDate} was cancelled.`,
          type: 'info',
        });
      }
    });

    res.json({ success: true });
  } catch (error) {
    sendError(res, 500, 'Failed to cancel trip.', error);
  }
});

apiRouter.post('/trips/:id/complete', requireAuth, async (req: AuthRequest, res) => {
  try {
    const tripId = parseId(req.params['id'] ?? '');
    if (!tripId) return sendError(res, 400, 'Invalid trip ID.');

    const existingRows = await db.select().from(trips).where(eq(trips.id, tripId));
    const existing = existingRows[0];
    if (!existing) return sendError(res, 404, 'Trip not found.');
    if (existing.creatorId !== req.profile!.id) {
      return sendError(res, 403, 'Only the trip creator can mark this trip as completed.');
    }
    if (existing.status !== 'active') {
      return sendError(res, 400, 'Only active trips can be marked completed.');
    }

    await db.transaction(async (tx) => {
      await tx
        .update(trips)
        .set({
          status: 'completed',
          creatorCompleted: true,
          updatedAt: new Date(),
        })
        .where(eq(trips.id, tripId));

      const passengers = await tx
        .select({ userId: tripParticipants.userId })
        .from(tripParticipants)
        .where(and(eq(tripParticipants.tripId, tripId), eq(tripParticipants.role, 'passenger')));

      for (const p of passengers) {
        await tx.insert(notifications).values({
          userId: p.userId,
          title: 'Confirm Ride Completion',
          message: `${req.profile!.fullName} marked ${existing.pickupLocation} → ${existing.destination} completed. Please confirm in My Trips.`,
          type: 'completed',
        });
      }
    });

    res.json({ success: true });
  } catch (error) {
    sendError(res, 500, 'Failed to mark trip completed.', error);
  }
});

apiRouter.post('/trips/:id/confirm-completion', requireAuth, async (req: AuthRequest, res) => {
  try {
    const tripId = parseId(req.params['id'] ?? '');
    if (!tripId) return sendError(res, 400, 'Invalid trip ID.');

    const participantRows = await db
      .select()
      .from(tripParticipants)
      .where(
        and(
          eq(tripParticipants.tripId, tripId),
          eq(tripParticipants.userId, req.profile!.id),
          eq(tripParticipants.role, 'passenger'),
        ),
      );

    const participant = participantRows[0];
    if (!participant) {
      return sendError(res, 403, 'Only joined passengers on this trip can confirm completion.');
    }

    const tripRows = await db.select().from(trips).where(eq(trips.id, tripId));
    const trip = tripRows[0];
    if (!trip || trip.status !== 'completed') {
      return sendError(res, 400, 'The trip creator must mark the trip completed first.');
    }

    await db.transaction(async (tx) => {
      await tx
        .update(tripParticipants)
        .set({
          passengerConfirmedCompletion: true,
          confirmedAt: new Date(),
        })
        .where(eq(tripParticipants.id, participant.id));

      await tx.insert(notifications).values({
        userId: trip.creatorId,
        title: 'Passenger Confirmed Completion',
        message: `${req.profile!.fullName} confirmed completion of ${trip.pickupLocation} → ${trip.destination}.`,
        type: 'completed',
      });
    });

    res.json({ success: true });
  } catch (error) {
    sendError(res, 500, 'Failed to confirm ride completion.', error);
  }
});

// ==========================================
// JOIN REQUESTS & MY TRIPS
// ==========================================

apiRouter.post('/trips/:id/join', requireAuth, async (req: AuthRequest, res) => {
  try {
    const tripId = parseId(req.params['id'] ?? '');
    if (!tripId) return sendError(res, 400, 'Invalid trip ID.');

    const passengerId = req.profile!.id;
    const boardingStop = String(req.body?.boardingStop ?? '').trim();
    const message = String(req.body?.message ?? '').trim();

    const tripRows = await db.select().from(trips).where(eq(trips.id, tripId));
    const trip = tripRows[0];
    if (!trip) return sendError(res, 404, 'Trip not found.');
    if (trip.creatorId === passengerId) {
      return sendError(res, 400, 'You cannot send a join request to your own trip.');
    }
    if (trip.status !== 'active') {
      return sendError(res, 400, 'This trip is no longer active.');
    }
    if (trip.availableSeats <= 0) {
      return sendError(res, 400, 'No seats are currently available on this trip.');
    }

    const existingReq = await db
      .select()
      .from(joinRequests)
      .where(and(eq(joinRequests.tripId, tripId), eq(joinRequests.passengerId, passengerId)));

    if (existingReq[0]) {
      return sendError(
        res,
        409,
        `You already have a ${existingReq[0].status} request for this trip.`,
      );
    }

    const created = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(joinRequests)
        .values({
          tripId,
          passengerId,
          boardingStop: boardingStop || trip.pickupLocation,
          message,
          status: 'pending',
        })
        .returning();

      await tx.insert(notifications).values({
        userId: trip.creatorId,
        title: 'New Join Request',
        message: `${req.profile!.fullName} requested to join ${trip.pickupLocation} → ${trip.destination}.`,
        type: 'request',
      });

      return inserted[0];
    });

    res.status(201).json({ joinRequest: created });
  } catch (error) {
    sendError(res, 500, 'Failed to submit join request.', error);
  }
});

apiRouter.post('/join-requests/:id/respond', requireAuth, async (req: AuthRequest, res) => {
  try {
    const requestId = parseId(req.params['id'] ?? '');
    if (!requestId) return sendError(res, 400, 'Invalid request ID.');

    const action = String(req.body?.action ?? '').trim();
    if (action !== 'accept' && action !== 'reject') {
      return sendError(res, 400, 'Action must be either accept or reject.');
    }

    const result = await db.transaction(async (tx) => {
      const reqRows = await tx.select().from(joinRequests).where(eq(joinRequests.id, requestId));
      const joinReq = reqRows[0];
      if (!joinReq) {
        return { errorStatus: 404, errorMsg: 'Join request not found.' };
      }

      const tripRows = await tx.select().from(trips).where(eq(trips.id, joinReq.tripId));
      const trip = tripRows[0];
      if (!trip) {
        return { errorStatus: 404, errorMsg: 'Associated trip not found.' };
      }
      if (trip.creatorId !== req.profile!.id) {
        return { errorStatus: 403, errorMsg: 'Only the trip creator can manage join requests.' };
      }
      if (joinReq.status !== 'pending') {
        return { errorStatus: 400, errorMsg: `This request has already been ${joinReq.status}.` };
      }

      if (action === 'accept') {
        if (trip.status !== 'active') {
          return { errorStatus: 400, errorMsg: 'Cannot accept requests for a non-active trip.' };
        }
        if (trip.availableSeats <= 0) {
          return { errorStatus: 400, errorMsg: 'No available seats remaining on this trip.' };
        }

        const updatedTrip = await tx
          .update(trips)
          .set({
            availableSeats: sql`${trips.availableSeats} - 1`,
            updatedAt: new Date(),
          })
          .where(and(eq(trips.id, trip.id), sql`${trips.availableSeats} > 0`))
          .returning();

        if (!updatedTrip[0]) {
          return { errorStatus: 400, errorMsg: 'No available seats remaining on this trip.' };
        }

        await tx
          .update(joinRequests)
          .set({ status: 'accepted', updatedAt: new Date() })
          .where(eq(joinRequests.id, requestId));

        await tx
          .insert(tripParticipants)
          .values({
            tripId: trip.id,
            userId: joinReq.passengerId,
            role: 'passenger',
          })
          .onConflictDoNothing();

        await tx.insert(notifications).values({
          userId: joinReq.passengerId,
          title: 'Join Request Accepted',
          message: `Your request for ${trip.pickupLocation} → ${trip.destination} (${trip.travelDate}) was accepted!`,
          type: 'accepted',
        });

        return { success: true, status: 'accepted', availableSeats: updatedTrip[0].availableSeats };
      } else {
        await tx
          .update(joinRequests)
          .set({ status: 'rejected', updatedAt: new Date() })
          .where(eq(joinRequests.id, requestId));

        await tx.insert(notifications).values({
          userId: joinReq.passengerId,
          title: 'Join Request Declined',
          message: `Your request for ${trip.pickupLocation} → ${trip.destination} was declined.`,
          type: 'rejected',
        });

        return { success: true, status: 'rejected', availableSeats: trip.availableSeats };
      }
    });

    if ('errorStatus' in result) {
      return sendError(res, result.errorStatus!, result.errorMsg!);
    }

    res.json(result);
  } catch (error) {
    sendError(res, 500, 'Failed to process join request.', error);
  }
});

apiRouter.post('/join-requests/:id/cancel', requireAuth, async (req: AuthRequest, res) => {
  try {
    const requestId = parseId(req.params['id'] ?? '');
    if (!requestId) return sendError(res, 400, 'Invalid request ID.');

    const rows = await db.select().from(joinRequests).where(eq(joinRequests.id, requestId));
    const existing = rows[0];
    if (!existing) return sendError(res, 404, 'Join request not found.');
    if (existing.passengerId !== req.profile!.id) {
      return sendError(res, 403, 'You can only cancel your own join requests.');
    }
    if (existing.status !== 'pending') {
      return sendError(res, 400, 'Only pending join requests can be withdrawn.');
    }

    await db.delete(joinRequests).where(eq(joinRequests.id, requestId));
    res.json({ success: true });
  } catch (error) {
    sendError(res, 500, 'Failed to withdraw join request.', error);
  }
});

apiRouter.get('/my-trips', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.profile!.id;

    const createdRows = await db
      .select()
      .from(trips)
      .where(eq(trips.creatorId, userId))
      .orderBy(desc(trips.createdAt));

    const createdWithDetails = await Promise.all(
      createdRows.map(async (trip) => {
        const [requests, participants] = await Promise.all([
          db
            .select({
              id: joinRequests.id,
              tripId: joinRequests.tripId,
              passengerId: joinRequests.passengerId,
              boardingStop: joinRequests.boardingStop,
              message: joinRequests.message,
              status: joinRequests.status,
              createdAt: joinRequests.createdAt,
              passengerName: profiles.fullName,
              passengerEmail: profiles.email,
              passengerVerification: profiles.verificationStatus,
            })
            .from(joinRequests)
            .innerJoin(profiles, eq(joinRequests.passengerId, profiles.id))
            .where(eq(joinRequests.tripId, trip.id))
            .orderBy(desc(joinRequests.createdAt)),
          db
            .select({
              id: tripParticipants.id,
              userId: tripParticipants.userId,
              role: tripParticipants.role,
              passengerConfirmedCompletion: tripParticipants.passengerConfirmedCompletion,
              confirmedAt: tripParticipants.confirmedAt,
              userName: profiles.fullName,
            })
            .from(tripParticipants)
            .innerJoin(profiles, eq(tripParticipants.userId, profiles.id))
            .where(and(eq(tripParticipants.tripId, trip.id), eq(tripParticipants.role, 'passenger'))),
        ]);

        return {
          ...trip,
          incomingRequests: requests,
          passengers: participants,
        };
      }),
    );

    const joinedRows = await db
      .select({
        participationId: tripParticipants.id,
        passengerConfirmedCompletion: tripParticipants.passengerConfirmedCompletion,
        confirmedAt: tripParticipants.confirmedAt,
        tripId: trips.id,
        pickupLocation: trips.pickupLocation,
        destination: trips.destination,
        intermediateStops: trips.intermediateStops,
        travelDate: trips.travelDate,
        departureTime: trips.departureTime,
        vehicleType: trips.vehicleType,
        totalSeats: trips.totalSeats,
        availableSeats: trips.availableSeats,
        estimatedTotalCost: trips.estimatedTotalCost,
        status: trips.status,
        creatorCompleted: trips.creatorCompleted,
        driverName: profiles.fullName,
        driverPhone: profiles.phone,
      })
      .from(tripParticipants)
      .innerJoin(trips, eq(tripParticipants.tripId, trips.id))
      .innerJoin(profiles, eq(trips.creatorId, profiles.id))
      .where(and(eq(tripParticipants.userId, userId), eq(tripParticipants.role, 'passenger')))
      .orderBy(desc(tripParticipants.joinedAt));

    const sentRequests = await db
      .select({
        id: joinRequests.id,
        tripId: joinRequests.tripId,
        boardingStop: joinRequests.boardingStop,
        message: joinRequests.message,
        status: joinRequests.status,
        createdAt: joinRequests.createdAt,
        pickupLocation: trips.pickupLocation,
        destination: trips.destination,
        travelDate: trips.travelDate,
        departureTime: trips.departureTime,
        vehicleType: trips.vehicleType,
        estimatedTotalCost: trips.estimatedTotalCost,
        totalSeats: trips.totalSeats,
        tripStatus: trips.status,
        driverName: profiles.fullName,
      })
      .from(joinRequests)
      .innerJoin(trips, eq(joinRequests.tripId, trips.id))
      .innerJoin(profiles, eq(trips.creatorId, profiles.id))
      .where(eq(joinRequests.passengerId, userId))
      .orderBy(desc(joinRequests.createdAt));

    res.json({
      createdTrips: createdWithDetails,
      joinedTrips: joinedRows,
      sentRequests,
    });
  } catch (error) {
    sendError(res, 500, 'Failed to load your trips.', error);
  }
});

// ==========================================
// DEMO WALLET ROUTES (ACADEMIC PROTOTYPE ONLY)
// ==========================================

apiRouter.get('/wallet', requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = req.profile!;
    const transactions = await db
      .select()
      .from(walletTransactions)
      .where(eq(walletTransactions.userId, profile.id))
      .orderBy(desc(walletTransactions.createdAt));

    res.json({
      demoWalletBalance: profile.demoWalletBalance,
      transactions,
    });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch demo wallet.', error);
  }
});

apiRouter.post('/wallet/demo-transaction', requireAuth, async (req: AuthRequest, res) => {
  try {
    const type = String(req.body?.type ?? '').trim();
    const amount = Number(req.body?.amount);
    const description = String(req.body?.description ?? '').trim();
    const tripIdRaw = req.body?.tripId ? Number(req.body.tripId) : null;

    if (type !== 'credit' && type !== 'debit') {
      return sendError(res, 400, 'Transaction type must be credit or debit.');
    }
    if (!Number.isInteger(amount) || amount <= 0 || amount > 50000) {
      return sendError(res, 400, 'Demo amount must be a whole number between ₹1 and ₹50,000.');
    }
    if (description.length < 3) {
      return sendError(res, 400, 'Please enter a short description for this demo entry.');
    }

    const result = await db.transaction(async (tx) => {
      const currentRows = await tx
        .select()
        .from(profiles)
        .where(eq(profiles.id, req.profile!.id));
      const current = currentRows[0];

      if (type === 'debit' && current.demoWalletBalance < amount) {
        return { errorStatus: 400, errorMsg: 'Insufficient demo balance for this simulated entry.' };
      }

      const nextBalance =
        type === 'credit'
          ? current.demoWalletBalance + amount
          : current.demoWalletBalance - amount;

      await tx
        .update(profiles)
        .set({ demoWalletBalance: nextBalance, updatedAt: new Date() })
        .where(eq(profiles.id, current.id));

      const inserted = await tx
        .insert(walletTransactions)
        .values({
          userId: current.id,
          tripId: tripIdRaw && Number.isInteger(tripIdRaw) ? tripIdRaw : null,
          type,
          amount,
          description: `${description} (Demo Only)`,
          isDemoOnly: true,
        })
        .returning();

      return { demoWalletBalance: nextBalance, transaction: inserted[0] };
    });

    if ('errorStatus' in result) {
      return sendError(res, result.errorStatus!, result.errorMsg!);
    }

    res.status(201).json(result);
  } catch (error) {
    sendError(res, 500, 'Failed to record demo wallet transaction.', error);
  }
});

// ==========================================
// SAFETY, COMPLAINTS & NOTIFICATIONS
// ==========================================

apiRouter.get('/complaints', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(complaints)
      .where(eq(complaints.reporterId, req.profile!.id))
      .orderBy(desc(complaints.createdAt));

    res.json({ complaints: rows });
  } catch (error) {
    sendError(res, 500, 'Failed to load complaints.', error);
  }
});

apiRouter.post('/complaints', requireAuth, async (req: AuthRequest, res) => {
  try {
    const category = String(req.body?.category ?? '').trim();
    const subject = String(req.body?.subject ?? '').trim();
    const description = String(req.body?.description ?? '').trim();
    const tripId = req.body?.tripId ? Number(req.body.tripId) : null;

    const allowedCategories = ['Safety', 'Driver Conduct', 'Route Issue', 'App Bug', 'Other'];
    if (!allowedCategories.includes(category)) {
      return sendError(res, 400, 'Please choose a valid complaint category.');
    }
    if (subject.length < 4) {
      return sendError(res, 400, 'Subject must be at least 4 characters.');
    }
    if (description.length < 10) {
      return sendError(res, 400, 'Description must be at least 10 characters.');
    }

    const created = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(complaints)
        .values({
          reporterId: req.profile!.id,
          tripId: tripId && Number.isInteger(tripId) ? tripId : null,
          category,
          subject,
          description,
          status: 'pending',
        })
        .returning();

      await tx.insert(notifications).values({
        userId: req.profile!.id,
        title: 'Report Submitted',
        message: `Your support report "${subject}" has been logged with status Pending.`,
        type: 'complaint',
      });

      return inserted[0];
    });

    res.status(201).json({ complaint: created });
  } catch (error) {
    sendError(res, 500, 'Failed to submit report.', error);
  }
});

apiRouter.get('/notifications', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, req.profile!.id))
      .orderBy(desc(notifications.createdAt))
      .limit(30);

    res.json({ notifications: rows });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch notifications.', error);
  }
});

apiRouter.post('/notifications/read-all', requireAuth, async (req: AuthRequest, res) => {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, req.profile!.id));

    res.json({ success: true });
  } catch (error) {
    sendError(res, 500, 'Failed to mark notifications read.', error);
  }
});

// ==========================================
// ADMIN DASHBOARD ROUTES (ROLE-PROTECTED)
// ==========================================

apiRouter.get('/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    await ensureDemoData();

    const [allUsers, allTrips, allComplaints] = await Promise.all([
      db
        .select({
          id: profiles.id,
          uid: profiles.uid,
          fullName: profiles.fullName,
          email: profiles.email,
          role: profiles.role,
          verificationStatus: profiles.verificationStatus,
          isDemo: profiles.isDemo,
          isSuspended: profiles.isSuspended,
          createdAt: profiles.createdAt,
        })
        .from(profiles)
        .orderBy(desc(profiles.createdAt)),
      db
        .select({
          id: trips.id,
          pickupLocation: trips.pickupLocation,
          destination: trips.destination,
          travelDate: trips.travelDate,
          departureTime: trips.departureTime,
          vehicleType: trips.vehicleType,
          totalSeats: trips.totalSeats,
          availableSeats: trips.availableSeats,
          estimatedTotalCost: trips.estimatedTotalCost,
          status: trips.status,
          isDemo: trips.isDemo,
          creatorName: profiles.fullName,
          creatorEmail: profiles.email,
        })
        .from(trips)
        .innerJoin(profiles, eq(trips.creatorId, profiles.id))
        .orderBy(desc(trips.createdAt)),
      db
        .select({
          id: complaints.id,
          category: complaints.category,
          subject: complaints.subject,
          description: complaints.description,
          status: complaints.status,
          adminNote: complaints.adminNote,
          createdAt: complaints.createdAt,
          reporterName: profiles.fullName,
          reporterEmail: profiles.email,
        })
        .from(complaints)
        .innerJoin(profiles, eq(complaints.reporterId, profiles.id))
        .orderBy(desc(complaints.createdAt)),
    ]);

    const stats = {
      totalUsers: allUsers.length,
      totalTrips: allTrips.length,
      activeTrips: allTrips.filter((t) => t.status === 'active').length,
      pendingComplaints: allComplaints.filter((c) => c.status === 'pending').length,
    };

    res.json({ stats, users: allUsers, trips: allTrips, complaints: allComplaints });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch admin overview.', error);
  }
});

apiRouter.patch('/admin/users/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const targetId = parseId(req.params['id'] ?? '');
    if (!targetId) return sendError(res, 400, 'Invalid user ID.');
    if (targetId === req.profile!.id) {
      return sendError(res, 400, 'You cannot suspend or demote your own active admin account.');
    }

    const existingRows = await db.select().from(profiles).where(eq(profiles.id, targetId));
    const existing = existingRows[0];
    if (!existing) return sendError(res, 404, 'User not found.');

    const role =
      req.body?.role === 'admin' || req.body?.role === 'user' ? req.body.role : existing.role;
    const isSuspended =
      typeof req.body?.isSuspended === 'boolean' ? req.body.isSuspended : existing.isSuspended;

    const updated = await db
      .update(profiles)
      .set({ role, isSuspended, updatedAt: new Date() })
      .where(eq(profiles.id, targetId))
      .returning();

    res.json({ user: toSafeProfile(updated[0]) });
  } catch (error) {
    sendError(res, 500, 'Failed to update user.', error);
  }
});

apiRouter.patch('/admin/trips/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const tripId = parseId(req.params['id'] ?? '');
    if (!tripId) return sendError(res, 400, 'Invalid trip ID.');

    const status = String(req.body?.status ?? '').trim();
    if (!['active', 'completed', 'cancelled'].includes(status)) {
      return sendError(res, 400, 'Status must be active, completed, or cancelled.');
    }

    const updated = await db
      .update(trips)
      .set({ status, updatedAt: new Date() })
      .where(eq(trips.id, tripId))
      .returning();

    if (!updated[0]) return sendError(res, 404, 'Trip not found.');
    res.json({ trip: updated[0] });
  } catch (error) {
    sendError(res, 500, 'Failed to update trip status.', error);
  }
});

apiRouter.delete('/admin/trips/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const tripId = parseId(req.params['id'] ?? '');
    if (!tripId) return sendError(res, 400, 'Invalid trip ID.');

    const deleted = await db.delete(trips).where(eq(trips.id, tripId)).returning({ id: trips.id });
    if (!deleted[0]) return sendError(res, 404, 'Trip not found.');
    res.json({ success: true });
  } catch (error) {
    sendError(res, 500, 'Failed to delete trip.', error);
  }
});

apiRouter.patch('/admin/complaints/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const complaintId = parseId(req.params['id'] ?? '');
    if (!complaintId) return sendError(res, 400, 'Invalid complaint ID.');

    const status = String(req.body?.status ?? '').trim();
    const adminNote = String(req.body?.adminNote ?? '').trim();

    if (!['pending', 'under_review', 'resolved'].includes(status)) {
      return sendError(res, 400, 'Complaint status must be pending, under_review, or resolved.');
    }

    const updated = await db.transaction(async (tx) => {
      const rows = await tx
        .update(complaints)
        .set({ status, adminNote, updatedAt: new Date() })
        .where(eq(complaints.id, complaintId))
        .returning();

      const item = rows[0];
      if (!item) return null;

      await tx.insert(notifications).values({
        userId: item.reporterId,
        title: 'Support Report Updated',
        message: `Your report "${item.subject}" status changed to ${status.replace('_', ' ')}.`,
        type: 'complaint',
      });

      return item;
    });

    if (!updated) return sendError(res, 404, 'Complaint not found.');
    res.json({ complaint: updated });
  } catch (error) {
    sendError(res, 500, 'Failed to update complaint.', error);
  }
});
