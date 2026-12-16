import {
  ConflictException,
  GoneException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../database/database.js';
import { type BookingRow, bookings, destinations } from '../database/schema.js';
import {
  type Booking,
  BookingStatus,
  type CreateBookingInput,
} from './booking.dto.js';
import { countTakenSeats } from './taken-seats.js';

const statusOf = ({ confirmedAt, expiresAt }: BookingRow): BookingStatus => {
  if (confirmedAt) {
    return BookingStatus.Confirmed;
  }
  return expiresAt > new Date() ? BookingStatus.Held : BookingStatus.Expired;
};

const toBooking = (row: BookingRow): Booking => {
  const { confirmedAt: _, ...booking } = row;
  return { ...booking, status: statusOf(row) };
};

@Injectable()
export class BookingsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  /**
   * Holds the seats until the booking expires. Locking the destination makes
   * simultaneous bookings wait for each other, so seats are never oversold.
   */
  create({
    destinationId,
    email,
    seats,
  }: CreateBookingInput): Promise<Booking> {
    return this.database.transaction(async (transaction) => {
      const [destination] = await transaction
        .select()
        .from(destinations)
        .where(
          and(
            eq(destinations.id, destinationId),
            gt(destinations.startsOn, sql`current_date`),
          ),
        )
        .for('update');
      if (!destination) {
        throw new NotFoundException('Destination not found');
      }

      const seatsLeft =
        destination.capacity -
        (await countTakenSeats(transaction, destinationId));
      if (seats > seatsLeft) {
        throw new ConflictException(
          seatsLeft > 0 ? `Only ${seatsLeft} seats left` : 'No seats left',
        );
      }

      const [booking] = await transaction
        .insert(bookings)
        .values({
          destinationId,
          email,
          seats,
          totalCents: seats * destination.priceCents,
        })
        .returning();
      return toBooking(booking);
    });
  }

  async findAll(): Promise<Booking[]> {
    const rows = await this.database
      .select()
      .from(bookings)
      .orderBy(desc(bookings.createdAt))
      .limit(100);
    return rows.map(toBooking);
  }

  async findOne(id: string): Promise<Booking> {
    const [booking] = await this.database
      .select()
      .from(bookings)
      .where(eq(bookings.id, id));
    if (!booking) {
      throw new NotFoundException('Booking not found');
    }
    return toBooking(booking);
  }

  async confirm(id: string): Promise<Booking> {
    const [confirmed] = await this.database
      .update(bookings)
      .set({ confirmedAt: sql`now()` })
      .where(
        and(
          eq(bookings.id, id),
          isNull(bookings.confirmedAt),
          gt(bookings.expiresAt, sql`now()`),
        ),
      )
      .returning();
    if (confirmed) {
      return toBooking(confirmed);
    }

    const { status } = await this.findOne(id);
    if (status === BookingStatus.Confirmed) {
      throw new ConflictException('This booking is already confirmed');
    }
    throw new GoneException('This booking has expired, please book again');
  }

  async cancel(id: string): Promise<void> {
    const cancelled = await this.database
      .delete(bookings)
      .where(eq(bookings.id, id))
      .returning({ id: bookings.id });
    if (cancelled.length === 0) {
      throw new NotFoundException('Booking not found');
    }
  }
}
