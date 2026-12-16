import { eq, gt, isNotNull, or, sql } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { bookings } from '../database/schema.js';

/** Seats that are confirmed, or held by a booking that has not expired yet. */
export const takenSeats = (database: Pick<Database, 'select'>) =>
  database
    .select({
      destinationId: bookings.destinationId,
      seats: sql`sum(${bookings.seats})`.mapWith(Number).as('seats'),
    })
    .from(bookings)
    .where(
      or(isNotNull(bookings.confirmedAt), gt(bookings.expiresAt, sql`now()`)),
    )
    .groupBy(bookings.destinationId)
    .as('taken');

export const countTakenSeats = async (
  database: Pick<Database, 'select'>,
  destinationId: string,
): Promise<number> => {
  const taken = takenSeats(database);
  const [row] = await database
    .select({ seats: taken.seats })
    .from(taken)
    .where(eq(taken.destinationId, destinationId));
  return row?.seats ?? 0;
};
