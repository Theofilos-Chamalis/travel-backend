import { Inject, Injectable, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { lt, sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import type { Environment } from '../config/environment.js';
import { DATABASE, type Database } from './database.js';
import { demoTrips } from './demo-trips.js';
import { destinations } from './schema.js';

@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly config: ConfigService<Environment, true>,
  ) {}

  async prepare(): Promise<void> {
    await migrate(this.database, { migrationsFolder: './drizzle' });
    if (this.config.get('SEED_DEMO_TRIPS', { infer: true })) {
      await this.seedDemoTrips();
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.database.$client.end();
  }

  private async seedDemoTrips(): Promise<void> {
    await this.database
      .insert(destinations)
      .values(demoTrips(new Date()))
      .onConflictDoUpdate({
        target: destinations.slug,
        set: {
          startsOn: sql`excluded.starts_on`,
          endsOn: sql`excluded.ends_on`,
        },
        setWhere: lt(destinations.startsOn, sql`current_date`),
      });
  }
}
