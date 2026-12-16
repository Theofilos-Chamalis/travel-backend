import { sql } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { TestApi } from './api.js';

describe('bookings', () => {
  let api: TestApi;
  let tripId: string;

  beforeAll(async () => {
    api = await TestApi.start();
  });
  beforeEach(async () => {
    await api.reset();
    ({ id: tripId } = await api.trip());
  });
  afterAll(() => api.stop());

  const seatsAvailable = async () => (await api.trip()).seatsAvailable;
  const confirm = (id: string) => api.call('POST', `/bookings/${id}/confirm`);
  const expire = (id: string) =>
    api.database.execute(
      sql`update bookings set expires_at = now() - interval '1 second' where id = ${id}`,
    );

  it('holds the seats, then confirms them', async () => {
    const { status, body } = await api.book(tripId, 2);

    expect(status).toBe(201);
    expect(body).toMatchObject({
      email: 'ada@example.com',
      seats: 2,
      status: 'held',
      totalCents: 439_800,
    });
    expect(
      Number(new Date(body.expiresAt)) - Number(new Date(body.createdAt)),
    ).toBe(15 * 60_000);
    expect(await seatsAvailable()).toBe(6);

    expect(await confirm(body.id)).toMatchObject({
      status: 200,
      body: { status: 'confirmed' },
    });
    expect(await seatsAvailable()).toBe(6);
    expect(await confirm(body.id)).toMatchObject({ status: 409 });
  });

  it('never sells more seats than the trip has', async () => {
    const replies = await Promise.all(
      Array.from({ length: 10 }, () => api.book(tripId, 1)),
    );

    const statuses = replies.map(({ status }) => status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(8);
    expect(statuses.filter((status) => status === 409)).toHaveLength(2);
    expect(await seatsAvailable()).toBe(0);
  });

  it('says how many seats are left', async () => {
    await api.book(tripId, 5);

    expect(await api.book(tripId, 5)).toMatchObject({
      status: 409,
      body: { message: 'Only 3 seats left' },
    });
  });

  it('gives expired seats back and refuses to confirm them', async () => {
    const { body } = await api.book(tripId, 5);
    await expire(body.id);

    expect(await seatsAvailable()).toBe(8);
    expect(await confirm(body.id)).toMatchObject({ status: 410 });
    expect(await api.call('GET', `/bookings/${body.id}`)).toMatchObject({
      body: { status: 'expired' },
    });
  });

  it('keeps a confirmed booking after its hold time', async () => {
    const { body } = await api.book(tripId, 5);
    await confirm(body.id);
    await expire(body.id);

    expect(await seatsAvailable()).toBe(3);
  });

  it('gives the seats back when a booking is cancelled', async () => {
    const { body } = await api.book(tripId, 5);
    await confirm(body.id);
    const cancel = () => api.call('DELETE', `/bookings/${body.id}`);

    expect((await cancel()).status).toBe(204);
    expect(await seatsAvailable()).toBe(8);
    expect((await cancel()).status).toBe(404);
  });

  it('refuses trips that do not exist or have already started', async () => {
    expect((await api.book(crypto.randomUUID(), 1)).status).toBe(404);

    await api.database.execute(
      sql`update destinations set starts_on = current_date where id = ${tripId}`,
    );
    expect((await api.book(tripId, 1)).status).toBe(404);
  });

  it.each([
    ['no seats', { seats: 0 }],
    ['too many seats', { seats: 6 }],
    ['part of a seat', { seats: 1.5 }],
    ['a bad email', { email: 'ada' }],
    ['its own confirmation', { confirmedAt: '2999-01-01' }],
  ])('rejects a booking with %s', async (_, change) => {
    const { status } = await api.call('POST', '/bookings', {
      body: {
        destinationId: tripId,
        email: 'ada@example.com',
        seats: 1,
        ...change,
      },
    });

    expect(status).toBe(400);
  });

  it('shows the list of bookings only to an admin', async () => {
    await api.book(tripId, 1);

    expect((await api.call('GET', '/bookings')).status).toBe(401);
    expect(
      (await api.call<object[]>('GET', '/bookings', { admin: true })).body,
    ).toHaveLength(1);
  });
});
