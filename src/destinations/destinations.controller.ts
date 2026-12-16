import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { AdminGuard } from '../common/admin.guard.js';
import { CapacityDto } from './capacity.dto.js';
import { CreateDestinationInput, Destination } from './destination.dto.js';
import { DestinationsService } from './destinations.service.js';

@ApiTags('Destinations')
@Controller('destinations')
export class DestinationsController {
  constructor(private readonly destinations: DestinationsService) {}

  /** Trips that have not started yet, soonest first */
  @Get()
  findUpcoming(): Promise<Destination[]> {
    return this.destinations.findUpcoming();
  }

  @Get(':slug')
  findBySlug(@Param('slug') slug: string): Promise<Destination> {
    return this.destinations.findBySlug(slug);
  }

  @Post()
  @UseGuards(AdminGuard)
  @ApiSecurity('admin')
  create(@Body() input: CreateDestinationInput): Promise<Destination> {
    return this.destinations.create(input);
  }

  @Patch(':id')
  @UseGuards(AdminGuard)
  @ApiSecurity('admin')
  setCapacity(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { capacity }: CapacityDto,
  ): Promise<Destination> {
    return this.destinations.setCapacity(id, capacity);
  }

  /** Also deletes the bookings of this destination */
  @Delete(':id')
  @HttpCode(204)
  @UseGuards(AdminGuard)
  @ApiSecurity('admin')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.destinations.remove(id);
  }
}
