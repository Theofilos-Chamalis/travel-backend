import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export interface Moods {
  nature: number;
  relax: number;
  history: number;
  culture: number;
  party: number;
}

export const destinations = pgTable(
  'destinations',
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: varchar({ length: 256 }).notNull().unique(),
    name: varchar({ length: 128 }).notNull(),
    description: text().notNull(),
    startsOn: date('starts_on').notNull(),
    endsOn: date('ends_on').notNull(),
    priceCents: integer('price_cents').notNull(),
    capacity: integer().notNull(),
    moods: jsonb().$type<Moods>().notNull(),
  },
  (table) => [
    check('destinations_dates', sql`${table.endsOn} >= ${table.startsOn}`),
    check('destinations_price', sql`${table.priceCents} >= 0`),
    check('destinations_capacity', sql`${table.capacity} >= 0`),
  ],
);

export const bookings = pgTable(
  'bookings',
  {
    id: uuid().primaryKey().defaultRandom(),
    destinationId: uuid('destination_id')
      .notNull()
      .references(() => destinations.id, { onDelete: 'cascade' }),
    email: varchar({ length: 256 }).notNull(),
    seats: integer().notNull(),
    totalCents: integer('total_cents').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true })
      .notNull()
      .default(sql`now() + interval '15 minutes'`),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
  },
  (table) => [
    index('bookings_destination_id').on(table.destinationId),
    check('bookings_seats', sql`${table.seats} > 0`),
  ],
);

export type DestinationRow = typeof destinations.$inferSelect;
export type BookingRow = typeof bookings.$inferSelect;
