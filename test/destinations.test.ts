import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DatabaseService } from '../src/database/database.service.js';
import type { Destination } from '../src/destinations/destination.dto.js';
import { TestApi } from './api.js';

const newTrip = {
  slug: 'norway-fjords',
  name: 'Norway: the fjords',
  description: 'By train and by boat.',
  startsOn: '2999-06-01',
  endsOn: '2999-06-08',
  priceCents: 180_000,
  capacity: 6,
  moods: { nature: 100, relax: 60, history: 20, culture: 30, party: 10 },
};

describe('destinations', () => {
  let api: TestApi;

  beforeAll(async () => {
    api = await TestApi.start();
  });
  beforeEach(() => api.reset());
  afterAll(() => api.stop());

  it('lists upcoming trips, soonest first', async () => {
    await api.database.execute(
      sql`update destinations set starts_on = '2020-01-01' where slug = 'peru-machu-picchu'`,
    );

    const { body } = await api.call<Destination[]>('GET', '/destinations');

    expect(body).toHaveLength(5);
    const dates = body.map(({ startsOn }) => startsOn);
    expect(dates).toEqual(dates.toSorted());
  });

  it('keeps the dates of the sample trips in the future', async () => {
    await api.database.execute(
      sql`update destinations set starts_on = '2020-01-01'`,
    );

    await api.app.get(DatabaseService).prepare();

    const { body } = await api.call<Destination[]>('GET', '/destinations');
    expect(body).toHaveLength(6);
  });

  it('finds a trip by its slug', async () => {
    expect(await api.trip()).toMatchObject({
      slug: 'iceland-northern-lights',
      capacity: 8,
      seatsAvailable: 8,
    });
    expect(await api.call('GET', '/destinations/atlantis')).toMatchObject({
      status: 404,
      body: { message: 'Destination not found' },
    });
  });

  it('lets only an admin manage trips', async () => {
    const { id } = await api.trip();

    const replies = await Promise.all([
      api.call('POST', '/destinations', { body: newTrip }),
      api.call('PATCH', `/destinations/${id}`, { body: { capacity: 1 } }),
      api.call('DELETE', `/destinations/${id}`),
    ]);

    expect(replies.map(({ status }) => status)).toEqual([401, 401, 401]);
  });

  it('creates a trip once', async () => {
    const create = () =>
      api.call('POST', '/destinations', { body: newTrip, admin: true });

    expect(await create()).toMatchObject({
      status: 201,
      body: { ...newTrip, seatsAvailable: 6 },
    });
    expect(await create()).toMatchObject({ status: 409 });
  });

  it.each([
    ['ends before it starts', { endsOn: '2999-05-01' }],
    ['has an impossible date', { startsOn: '2999-02-31' }],
    ['has a mood above 100', { moods: { ...newTrip.moods, party: 101 } }],
    ['has no moods', { moods: undefined }],
    ['has a slug with spaces', { slug: 'norway fjords' }],
    ['has an unknown field', { discount: 10 }],
  ])('rejects a trip that %s', async (_, change) => {
    const { status } = await api.call('POST', '/destinations', {
      body: { ...newTrip, ...change },
      admin: true,
    });

    expect(status).toBe(400);
  });

  it('does not shrink a trip below the seats already taken', async () => {
    const { id } = await api.trip();
    await api.book(id, 3);
    const resize = (capacity: number) =>
      api.call('PATCH', `/destinations/${id}`, {
        body: { capacity },
        admin: true,
      });

    expect(await resize(2)).toMatchObject({ status: 409 });
    expect(await resize(4)).toMatchObject({
      status: 200,
      body: { capacity: 4, seatsAvailable: 1 },
    });
  });

  it('deletes a trip together with its bookings', async () => {
    const { id } = await api.trip();
    const { body: booking } = await api.book(id, 1);

    const remove = () =>
      api.call('DELETE', `/destinations/${id}`, { admin: true });

    expect((await remove()).status).toBe(204);
    expect((await remove()).status).toBe(404);
    expect((await api.call('GET', `/bookings/${booking.id}`)).status).toBe(404);
  });
});
