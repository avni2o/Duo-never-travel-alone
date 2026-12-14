import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const profiles = pgTable(
  'profiles',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash'),
    role: text('role').notNull().default('user'), // 'user' | 'admin'
    phone: text('phone').notNull().default(''),
    emergencyContactName: text('emergency_contact_name').notNull().default(''),
    emergencyContactPhone: text('emergency_contact_phone').notNull().default(''),
    verificationStatus: text('verification_status').notNull().default('verified_prototype'),
    demoWalletBalance: integer('demo_wallet_balance').notNull().default(2500),
    isDemo: boolean('is_demo').notNull().default(false),
    isSuspended: boolean('is_suspended').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('profiles_role_idx').on(table.role)],
);

export const trips = pgTable(
  'trips',
  {
    id: serial('id').primaryKey(),
    creatorId: integer('creator_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    pickupLocation: text('pickup_location').notNull(),
    destination: text('destination').notNull(),
    intermediateStops: jsonb('intermediate_stops').$type<string[]>().notNull().default([]),
    travelDate: text('travel_date').notNull(), // YYYY-MM-DD
    departureTime: text('departure_time').notNull(), // HH:mm
    vehicleType: text('vehicle_type').notNull(), // 'Bike' | 'Car'
    totalSeats: integer('total_seats').notNull(),
    availableSeats: integer('available_seats').notNull(),
    estimatedTotalCost: integer('estimated_total_cost').notNull(),
    notes: text('notes').notNull().default(''),
    status: text('status').notNull().default('active'), // 'active' | 'completed' | 'cancelled'
    creatorCompleted: boolean('creator_completed').notNull().default(false),
    isDemo: boolean('is_demo').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('trips_creator_idx').on(table.creatorId),
    index('trips_date_idx').on(table.travelDate),
    index('trips_status_idx').on(table.status),
  ],
);

export const joinRequests = pgTable(
  'join_requests',
  {
    id: serial('id').primaryKey(),
    tripId: integer('trip_id')
      .references(() => trips.id, { onDelete: 'cascade' })
      .notNull(),
    passengerId: integer('passenger_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    boardingStop: text('boarding_stop').notNull().default(''),
    message: text('message').notNull().default(''),
    status: text('status').notNull().default('pending'), // 'pending' | 'accepted' | 'rejected' | 'cancelled'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('join_requests_trip_passenger_uidx').on(table.tripId, table.passengerId),
    index('join_requests_passenger_idx').on(table.passengerId),
    index('join_requests_status_idx').on(table.status),
  ],
);

export const tripParticipants = pgTable(
  'trip_participants',
  {
    id: serial('id').primaryKey(),
    tripId: integer('trip_id')
      .references(() => trips.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    role: text('role').notNull().default('passenger'), // 'driver' | 'passenger'
    passengerConfirmedCompletion: boolean('passenger_confirmed_completion')
      .notNull()
      .default(false),
    confirmedAt: timestamp('confirmed_at'),
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('trip_participants_trip_user_uidx').on(table.tripId, table.userId),
    index('trip_participants_user_idx').on(table.userId),
  ],
);

export const walletTransactions = pgTable(
  'wallet_transactions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    tripId: integer('trip_id').references(() => trips.id, { onDelete: 'set null' }),
    type: text('type').notNull(), // 'credit' | 'debit'
    amount: integer('amount').notNull(),
    description: text('description').notNull(),
    isDemoOnly: boolean('is_demo_only').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('wallet_transactions_user_idx').on(table.userId)],
);

export const complaints = pgTable(
  'complaints',
  {
    id: serial('id').primaryKey(),
    reporterId: integer('reporter_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    tripId: integer('trip_id').references(() => trips.id, { onDelete: 'set null' }),
    category: text('category').notNull(), // 'Safety' | 'Driver Conduct' | 'Route Issue' | 'App Bug' | 'Other'
    subject: text('subject').notNull(),
    description: text('description').notNull(),
    status: text('status').notNull().default('pending'), // 'pending' | 'under_review' | 'resolved'
    adminNote: text('admin_note').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('complaints_reporter_idx').on(table.reporterId),
    index('complaints_status_idx').on(table.status),
  ],
);

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => profiles.id, { onDelete: 'cascade' })
      .notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    type: text('type').notNull().default('info'), // 'info' | 'request' | 'accepted' | 'rejected' | 'completed' | 'complaint'
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('notifications_user_idx').on(table.userId)],
);

export const appSettings = pgTable('app_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const profilesRelations = relations(profiles, ({ many }) => ({
  createdTrips: many(trips),
  joinRequests: many(joinRequests),
  participations: many(tripParticipants),
  walletTransactions: many(walletTransactions),
  complaints: many(complaints),
  notifications: many(notifications),
}));

export const tripsRelations = relations(trips, ({ one, many }) => ({
  creator: one(profiles, {
    fields: [trips.creatorId],
    references: [profiles.id],
  }),
  joinRequests: many(joinRequests),
  participants: many(tripParticipants),
}));

export const joinRequestsRelations = relations(joinRequests, ({ one }) => ({
  trip: one(trips, {
    fields: [joinRequests.tripId],
    references: [trips.id],
  }),
  passenger: one(profiles, {
    fields: [joinRequests.passengerId],
    references: [profiles.id],
  }),
}));

export const tripParticipantsRelations = relations(tripParticipants, ({ one }) => ({
  trip: one(trips, {
    fields: [tripParticipants.tripId],
    references: [trips.id],
  }),
  user: one(profiles, {
    fields: [tripParticipants.userId],
    references: [profiles.id],
  }),
}));
