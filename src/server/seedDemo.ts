import { eq, sql } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { profiles, tripParticipants, trips, walletTransactions } from '../db/schema.ts';

let seedPromise: Promise<void> | null = null;
let hasSeeded = false;

export async function ensureDemoData(): Promise<void> {
  if (hasSeeded) return;
  if (seedPromise) {
    await seedPromise;
    return;
  }

  seedPromise = (async () => {
    try {
      const existing = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(trips)
        .where(eq(trips.isDemo, true));

      if ((existing[0]?.count ?? 0) > 0) {
        hasSeeded = true;
        return;
      }

      const demoDrivers = [
        {
          uid: 'demo_driver_aarav',
          fullName: 'Aarav Verma (Demo)',
          email: 'demo.aarav@duo-prototype.local',
          phone: '+91 98000 11201',
          emergencyContactName: 'Rajesh Verma',
          emergencyContactPhone: '+91 98000 11200',
        },
        {
          uid: 'demo_driver_priya',
          fullName: 'Priya Singh (Demo)',
          email: 'demo.priya@duo-prototype.local',
          phone: '+91 98000 22402',
          emergencyContactName: 'Sunita Singh',
          emergencyContactPhone: '+91 98000 22400',
        },
        {
          uid: 'demo_driver_rohan',
          fullName: 'Rohan Yadav (Demo)',
          email: 'demo.rohan@duo-prototype.local',
          phone: '+91 98000 33603',
          emergencyContactName: 'Mahesh Yadav',
          emergencyContactPhone: '+91 98000 33600',
        },
        {
          uid: 'demo_driver_ananya',
          fullName: 'Ananya Mishra (Demo)',
          email: 'demo.ananya@duo-prototype.local',
          phone: '+91 98000 44804',
          emergencyContactName: 'Alok Mishra',
          emergencyContactPhone: '+91 98000 44800',
        },
      ];

      const driverIds: Record<string, number> = {};

      for (const driver of demoDrivers) {
        const upserted = await db
          .insert(profiles)
          .values({
            uid: driver.uid,
            fullName: driver.fullName,
            email: driver.email,
            passwordHash: null,
            role: 'user',
            phone: driver.phone,
            emergencyContactName: driver.emergencyContactName,
            emergencyContactPhone: driver.emergencyContactPhone,
            verificationStatus: 'demo_verified_profile',
            demoWalletBalance: 2500,
            isDemo: true,
          })
          .onConflictDoUpdate({
            target: profiles.uid,
            set: { fullName: driver.fullName, isDemo: true },
          })
          .returning({ id: profiles.id });

        driverIds[driver.uid] = upserted[0].id;
      }

      const sampleTrips = [
        {
          creatorId: driverIds['demo_driver_aarav'],
          pickupLocation: 'Mau',
          destination: 'Varanasi',
          intermediateStops: ['Ghazipur', 'Saidpur'],
          travelDate: '2026-12-15',
          departureTime: '07:30',
          vehicleType: 'Bike',
          totalSeats: 1,
          availableSeats: 1,
          estimatedTotalCost: 340,
          notes: 'Sample Demo Ride: Starting near Mau Junction. Spare ISI helmet available for co-rider.',
          status: 'active',
          isDemo: true,
        },
        {
          creatorId: driverIds['demo_driver_priya'],
          pickupLocation: 'Mau',
          destination: 'Gorakhpur',
          intermediateStops: ['Dohrighat', 'Barhalganj'],
          travelDate: '2026-12-16',
          departureTime: '08:00',
          vehicleType: 'Car',
          totalSeats: 3,
          availableSeats: 3,
          estimatedTotalCost: 900,
          notes: 'Sample Demo Ride: AC hatchback via NH-24. Comfortable highway journey with luggage space.',
          status: 'active',
          isDemo: true,
        },
        {
          creatorId: driverIds['demo_driver_rohan'],
          pickupLocation: 'Azamgarh',
          destination: 'Mau',
          intermediateStops: ['Muhammadabad Gohna'],
          travelDate: '2026-12-14',
          departureTime: '09:15',
          vehicleType: 'Bike',
          totalSeats: 1,
          availableSeats: 1,
          estimatedTotalCost: 160,
          notes: 'Sample Demo Ride: Daily morning commute heading toward Government Polytechnic Mau.',
          status: 'active',
          isDemo: true,
        },
        {
          creatorId: driverIds['demo_driver_ananya'],
          pickupLocation: 'Mau',
          destination: 'Lucknow',
          intermediateStops: ['Azamgarh', 'Sultanpur'],
          travelDate: '2026-12-18',
          departureTime: '06:00',
          vehicleType: 'Car',
          totalSeats: 3,
          availableSeats: 2,
          estimatedTotalCost: 2200,
          notes: 'Sample Demo Ride: Early morning Purvanchal Expressway carpool. Splitting fuel & toll evenly.',
          status: 'active',
          isDemo: true,
        },
      ];

      for (const item of sampleTrips) {
        const insertedTrip = await db.insert(trips).values(item).returning({ id: trips.id });
        const tripId = insertedTrip[0].id;
        await db
          .insert(tripParticipants)
          .values({
            tripId,
            userId: item.creatorId,
            role: 'driver',
          })
          .onConflictDoNothing();
      }

      await db.insert(walletTransactions).values({
        userId: driverIds['demo_driver_aarav'],
        type: 'credit',
        amount: 2500,
        description: 'Sample demo wallet allocation (Academic prototype)',
        isDemoOnly: true,
      });

      hasSeeded = true;
    } catch (error) {
      console.error('Demo seed skipped or failed:', error);
    } finally {
      seedPromise = null;
    }
  })();

  await seedPromise;
}
