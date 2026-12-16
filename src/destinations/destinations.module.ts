import { Module } from '@nestjs/common';
import { DestinationsController } from './destinations.controller.js';
import { DestinationsResolver } from './destinations.resolver.js';
import { DestinationsService } from './destinations.service.js';

@Module({
  controllers: [DestinationsController],
  providers: [DestinationsService, DestinationsResolver],
})
export class DestinationsModule {}
