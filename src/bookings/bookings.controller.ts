import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../common/admin.guard.js';
import { Booking, CreateBookingInput } from './booking.dto.js';
import { BookingsService } from './bookings.service.js';

@ApiTags('Bookings')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  /** Holds the seats for 15 minutes */
  @Post()
  create(@Body() input: CreateBookingInput): Promise<Booking> {
    return this.bookings.create(input);
  }

  /** The 100 most recent bookings */
  @Get()
  @UseGuards(AdminGuard)
  @ApiSecurity('admin')
  findAll(): Promise<Booking[]> {
    return this.bookings.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Booking> {
    return this.bookings.findOne(id);
  }

  @Post(':id/confirm')
  @HttpCode(200)
  confirm(@Param('id', ParseUUIDPipe) id: string): Promise<Booking> {
    return this.bookings.confirm(id);
  }

  @Delete(':id')
  @HttpCode(204)
  cancel(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.bookings.cancel(id);
  }
}
