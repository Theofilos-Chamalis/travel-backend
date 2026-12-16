import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller.js';
import { BookingsResolver } from './bookings.resolver.js';
import { BookingsService } from './bookings.service.js';

@Module({
  controllers: [BookingsController],
  providers: [BookingsService, BookingsResolver],
})
export class BookingsModule {}
