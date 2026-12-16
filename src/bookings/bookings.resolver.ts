import { ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AdminGuard } from '../common/admin.guard.js';
import { Booking, CreateBookingInput } from './booking.dto.js';
import { BookingsService } from './bookings.service.js';

@Resolver(() => Booking)
export class BookingsResolver {
  constructor(private readonly bookings: BookingsService) {}

  @Query(() => [Booking], { name: 'bookings' })
  @UseGuards(AdminGuard)
  findAll(): Promise<Booking[]> {
    return this.bookings.findAll();
  }

  @Query(() => Booking, { name: 'booking' })
  findOne(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
  ): Promise<Booking> {
    return this.bookings.findOne(id);
  }

  @Mutation(() => Booking)
  createBooking(@Args('input') input: CreateBookingInput): Promise<Booking> {
    return this.bookings.create(input);
  }

  @Mutation(() => Booking)
  confirmBooking(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
  ): Promise<Booking> {
    return this.bookings.confirm(id);
  }

  @Mutation(() => Boolean)
  async cancelBooking(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
  ): Promise<boolean> {
    await this.bookings.cancel(id);
    return true;
  }
}
