import { ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AdminGuard } from '../common/admin.guard.js';
import { CapacityDto } from './capacity.dto.js';
import { CreateDestinationInput, Destination } from './destination.dto.js';
import { DestinationsService } from './destinations.service.js';

@Resolver(() => Destination)
export class DestinationsResolver {
  constructor(private readonly destinations: DestinationsService) {}

  @Query(() => [Destination], { name: 'destinations' })
  findUpcoming(): Promise<Destination[]> {
    return this.destinations.findUpcoming();
  }

  @Query(() => Destination, { name: 'destination' })
  findBySlug(@Args('slug') slug: string): Promise<Destination> {
    return this.destinations.findBySlug(slug);
  }

  @Mutation(() => Destination)
  @UseGuards(AdminGuard)
  createDestination(
    @Args('input') input: CreateDestinationInput,
  ): Promise<Destination> {
    return this.destinations.create(input);
  }

  @Mutation(() => Destination)
  @UseGuards(AdminGuard)
  setCapacity(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
    @Args() { capacity }: CapacityDto,
  ): Promise<Destination> {
    return this.destinations.setCapacity(id, capacity);
  }

  @Mutation(() => Boolean)
  @UseGuards(AdminGuard)
  async deleteDestination(
    @Args('id', { type: () => ID }, ParseUUIDPipe) id: string,
  ): Promise<boolean> {
    await this.destinations.remove(id);
    return true;
  }
}
