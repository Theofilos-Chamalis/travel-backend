import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { asc, eq, getTableColumns, gt, sql, type SQL } from 'drizzle-orm';
import { countTakenSeats, takenSeats } from '../bookings/taken-seats.js';
import { isUniqueViolation } from '../common/unique-violation.js';
import { DATABASE, type Database } from '../database/database.js';
import { destinations } from '../database/schema.js';
import type { CreateDestinationInput, Destination } from './destination.dto.js';

@Injectable()
export class DestinationsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  findUpcoming(): Promise<Destination[]> {
    return this.select(gt(destinations.startsOn, sql`current_date`));
  }

  async findBySlug(slug: string): Promise<Destination> {
    const [destination] = await this.select(eq(destinations.slug, slug));
    if (!destination) {
      throw new NotFoundException('Destination not found');
    }
    return destination;
  }

  async create(input: CreateDestinationInput): Promise<Destination> {
    if (input.endsOn < input.startsOn) {
      throw new BadRequestException('endsOn must not be before startsOn');
    }
    try {
      const [created] = await this.database
        .insert(destinations)
        .values(input)
        .returning();
      return { ...created, seatsAvailable: created.capacity };
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('This slug is already in use');
      }
      throw error;
    }
  }

  setCapacity(id: string, capacity: number): Promise<Destination> {
    return this.database.transaction(async (transaction) => {
      const [destination] = await transaction
        .select()
        .from(destinations)
        .where(eq(destinations.id, id))
        .for('update');
      if (!destination) {
        throw new NotFoundException('Destination not found');
      }
      const taken = await countTakenSeats(transaction, id);
      if (capacity < taken) {
        throw new ConflictException(`${taken} seats are already taken`);
      }
      await transaction
        .update(destinations)
        .set({ capacity })
        .where(eq(destinations.id, id));
      return { ...destination, capacity, seatsAvailable: capacity - taken };
    });
  }

  async remove(id: string): Promise<void> {
    const removed = await this.database
      .delete(destinations)
      .where(eq(destinations.id, id))
      .returning({ id: destinations.id });
    if (removed.length === 0) {
      throw new NotFoundException('Destination not found');
    }
  }

  private select(where: SQL): Promise<Destination[]> {
    const taken = takenSeats(this.database);
    return this.database
      .select({
        ...getTableColumns(destinations),
        seatsAvailable:
          sql`${destinations.capacity} - coalesce(${taken.seats}, 0)`.mapWith(
            Number,
          ),
      })
      .from(destinations)
      .leftJoin(taken, eq(taken.destinationId, destinations.id))
      .where(where)
      .orderBy(asc(destinations.startsOn), asc(destinations.name));
  }
}
