import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage } from '@nestjs/throttler';
import { sql } from 'drizzle-orm';
import { inject } from 'vitest';
import { setUpApp } from '../src/app.setup.js';
import type { Booking } from '../src/bookings/booking.dto.js';
import { DATABASE, type Database } from '../src/database/database.js';
import { DatabaseService } from '../src/database/database.service.js';
import type { Destination } from '../src/destinations/destination.dto.js';

export const ADMIN_KEY = 'test-admin-key-of-at-least-32-characters';

const noLimit = {
  increment: () =>
    Promise.resolve({
      totalHits: 1,
      timeToExpire: 0,
      isBlocked: false,
      timeToBlockExpire: 0,
    }),
};

interface Call {
  body?: object;
  admin?: boolean;
}

interface Reply<T> {
  status: number;
  body: T;
}

interface GraphqlReply<T> {
  data: T;
  errors?: { message: string; extensions?: { code: number } }[];
}

export class TestApi {
  private constructor(
    readonly app: NestFastifyApplication,
    readonly database: Database,
  ) {}

  static async start({ rateLimit = false } = {}): Promise<TestApi> {
    process.env.DATABASE_URL = inject('databaseUrl');
    process.env.ADMIN_API_KEY = ADMIN_KEY;
    process.env.SEED_DEMO_TRIPS = 'true';
    const { AppModule } = await import('../src/app.module.js');

    const builder = Test.createTestingModule({ imports: [AppModule] });
    if (!rateLimit) {
      builder.overrideProvider(ThrottlerStorage).useValue(noLimit);
    }
    const module = await builder.compile();
    const app = module.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter(),
      { logger: false },
    );
    await setUpApp(app);
    await app.init();
    await app.getHttpAdapter().getInstance().ready();

    const api = new TestApi(app, app.get<Database>(DATABASE));
    await app.get(DatabaseService).prepare();
    await api.reset();
    return api;
  }

  async reset(): Promise<void> {
    await this.database.execute(sql`truncate destinations cascade`);
    await this.app.get(DatabaseService).prepare();
  }

  stop(): Promise<void> {
    return this.app.close();
  }

  async call<T = { message: string }>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    url: string,
    { body, admin }: Call = {},
  ): Promise<Reply<T>> {
    const response = await this.app.inject({
      method,
      url,
      payload: body,
      headers: admin ? { 'x-api-key': ADMIN_KEY } : {},
    });
    return {
      status: response.statusCode,
      body: response.body ? response.json<T>() : (undefined as T),
    };
  }

  async graphql<T>(
    query: string,
    variables: object = {},
    admin = false,
  ): Promise<GraphqlReply<T>> {
    const { body } = await this.call<GraphqlReply<T>>('POST', '/graphql', {
      body: { query, variables },
      admin,
    });
    return body;
  }

  async trip(slug = 'iceland-northern-lights'): Promise<Destination> {
    const { body } = await this.call<Destination>(
      'GET',
      `/destinations/${slug}`,
    );
    return body;
  }

  book(destinationId: string, seats: number): Promise<Reply<Booking>> {
    return this.call<Booking>('POST', '/bookings', {
      body: { destinationId, email: 'ada@example.com', seats },
    });
  }
}
