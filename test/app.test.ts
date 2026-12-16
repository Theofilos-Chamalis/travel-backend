import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { validateEnvironment } from '../src/config/environment.js';
import { TestApi } from './api.js';

describe('app', () => {
  let api: TestApi;

  beforeAll(async () => {
    api = await TestApi.start({ rateLimit: true });
  });
  afterAll(() => api.stop());

  it('reports its health', async () => {
    expect(await api.call('GET', '/health')).toEqual({
      status: 200,
      body: { status: 'ok' },
    });
  });

  it('serves the API docs', async () => {
    const { body } = await api.call<{ paths: object }>('GET', '/docs-json');

    expect(Object.keys(body.paths)).toContain('/bookings/{id}/confirm');
  });

  it('limits the number of requests, on REST and GraphQL alike', async () => {
    for (let request = 0; request < 100; request += 1) {
      await api.call('GET', '/destinations');
    }
    expect((await api.call('GET', '/destinations')).status).toBe(429);

    const ask = () => api.graphql('{ destinations { slug } }');
    for (let request = 0; request < 100; request += 1) {
      await ask();
    }
    expect((await ask()).errors?.[0].message).toContain('Too Many Requests');
  });
});

describe('environment', () => {
  const DATABASE_URL = 'postgres://localhost/travel';

  it('fills in the defaults', () => {
    expect(validateEnvironment({ DATABASE_URL, ADMIN_API_KEY: '' })).toEqual({
      PORT: '3000',
      DATABASE_URL,
      CORS_ORIGINS: '',
      SEED_DEMO_TRIPS: false,
    });
  });

  it('refuses to start with a missing database or a short admin key', () => {
    expect(() => validateEnvironment({ ADMIN_API_KEY: 'short' })).toThrow(
      /DATABASE_URL[^]*ADMIN_API_KEY/,
    );
  });
});
