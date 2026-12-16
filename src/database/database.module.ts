import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/postgres-js';
import type { Environment } from '../config/environment.js';
import { DATABASE, type Database } from './database.js';
import { DatabaseService } from './database.service.js';

@Global()
@Module({
  providers: [
    {
      provide: DATABASE,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Environment, true>): Database =>
        drizzle({
          connection: {
            url: config.get('DATABASE_URL', { infer: true }),
            onnotice: () => undefined,
          },
        }),
    },
    DatabaseService,
  ],
  exports: [DATABASE],
})
export class DatabaseModule {}
