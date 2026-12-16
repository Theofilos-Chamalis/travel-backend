import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';
import { setUpApp } from './app.setup.js';
import type { Environment } from './config/environment.js';
import { DatabaseService } from './database/database.service.js';

const app = await NestFactory.create<NestFastifyApplication>(
  AppModule,
  new FastifyAdapter(),
);
await setUpApp(app);
await app.get(DatabaseService).prepare();

const port = app
  .get<ConfigService<Environment, true>>(ConfigService)
  .get('PORT', { infer: true });
await app.listen(port, '0.0.0.0');
Logger.log(`REST docs: http://localhost:${port}/docs`, 'Bootstrap');
Logger.log(`GraphiQL: http://localhost:${port}/graphiql`, 'Bootstrap');
