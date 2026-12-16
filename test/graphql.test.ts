import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Booking } from '../src/bookings/booking.dto.js';
import type { Destination } from '../src/destinations/destination.dto.js';
import { TestApi } from './api.js';

const BOOK = `mutation ($input: CreateBookingInput!) {
  createBooking(input: $input) { id status totalCents expiresAt }
}`;

describe('GraphQL', () => {
  let api: TestApi;

  beforeAll(async () => {
    api = await TestApi.start();
  });
  beforeEach(() => api.reset());
  afterAll(() => api.stop());

  it('reads trips', async () => {
    const { data } = await api.graphql<{
      destinations: Destination[];
      destination: Destination;
    }>(`{
      destinations { slug }
      destination(slug: "peru-machu-picchu") { name seatsAvailable moods { history } }
    }`);

    expect(data.destinations).toHaveLength(6);
    expect(data.destination).toEqual({
      name: 'Peru: the road to Machu Picchu',
      seatsAvailable: 10,
      moods: { history: 90 },
    });
  });

  it('books, confirms and cancels', async () => {
    const { id: destinationId } = await api.trip();
    const { data } = await api.graphql<{ createBooking: Booking }>(BOOK, {
      input: { destinationId, email: 'ada@example.com', seats: 1 },
    });
    expect(data.createBooking).toMatchObject({
      status: 'Held',
      totalCents: 219_900,
    });

    const { id } = data.createBooking;
    expect(
      await api.graphql(
        'mutation ($id: ID!) { confirmBooking(id: $id) { status } }',
        { id },
      ),
    ).toEqual({ data: { confirmBooking: { status: 'Confirmed' } } });
    expect(
      await api.graphql('mutation ($id: ID!) { cancelBooking(id: $id) }', {
        id,
      }),
    ).toEqual({ data: { cancelBooking: true } });
  });

  it('explains what went wrong', async () => {
    const { id: destinationId } = await api.trip();
    await api.book(destinationId, 5);

    const full = await api.graphql(BOOK, {
      input: { destinationId, email: 'ada@example.com', seats: 5 },
    });
    expect(full.errors?.[0].message).toBe('Only 3 seats left');

    const invalid = await api.graphql(BOOK, {
      input: { destinationId, email: 'ada', seats: 5 },
    });
    expect(invalid.errors?.[0].message).toBe('email must be an email');
  });

  it('keeps admin actions behind the key', async () => {
    const query = '{ bookings { id } }';

    expect((await api.graphql(query)).errors?.[0].message).toBe(
      'A valid x-api-key header is required',
    );
    expect(await api.graphql(query, {}, true)).toEqual({
      data: { bookings: [] },
    });
  });
});
