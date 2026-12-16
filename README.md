# Travel backend

An API for a small travel agency: browse trips, hold seats for 15 minutes, then confirm the booking. Everything is available over both REST and GraphQL. Built with [NestJS](https://nestjs.com) on Fastify, [Drizzle](https://orm.drizzle.team) and PostgreSQL.

The website that uses it is [travel-frontend](https://github.com/Theofilos-Chamalis/travel-frontend).

## Quick start

With Docker:

```bash
cp .env.example .env
docker compose up --build
```

Or with Node.js 22.13 or newer, and only the database in Docker:

```bash
cp .env.example .env
docker compose up --detach postgres
npm install
npm run dev
```

The tables are created on the first start, along with six sample trips.

- REST docs: <http://localhost:3000/docs>
- GraphiQL: <http://localhost:3000/graphiql>

## Endpoints

| REST                         | GraphQL                     | What it does                            |
| ---------------------------- | --------------------------- | --------------------------------------- |
| `GET /destinations`          | `destinations`              | Upcoming trips with the seats left      |
| `GET /destinations/:slug`    | `destination(slug)`         | One trip                                |
| `POST /destinations`         | `createDestination(input)`  | Adds a trip (admin)                     |
| `PATCH /destinations/:id`    | `setCapacity(id, capacity)` | Changes the number of seats (admin)     |
| `DELETE /destinations/:id`   | `deleteDestination(id)`     | Deletes a trip and its bookings (admin) |
| `POST /bookings`             | `createBooking(input)`      | Holds 1 to 5 seats for 15 minutes       |
| `GET /bookings/:id`          | `booking(id)`               | One booking                             |
| `POST /bookings/:id/confirm` | `confirmBooking(id)`        | Confirms a held booking                 |
| `DELETE /bookings/:id`       | `cancelBooking(id)`         | Cancels a booking, held or confirmed    |
| `GET /bookings`              | `bookings`                  | The 100 latest bookings (admin)         |
| `GET /health`                |                             | Checks the API and the database         |

Admin actions need an `x-api-key` header with the value of `ADMIN_API_KEY`. Without that setting they are switched off.

## How seats work

There is no seat counter that can drift. The seats left are always the capacity of the trip minus its confirmed bookings and the ones still on hold. A booking locks its trip while it checks and writes, so two people can't get the last seat. If a booking is not confirmed within 15 minutes, its seats are free again without a cleanup job.

Prices are in cents, and a booking keeps the price it was made with.

Whoever has the id of a booking can see, confirm or cancel it. Ids are random, so treat them like a private link. There is no payment step: this is a sample project, and `confirm` is where one would go.

## Settings

| Variable          | Default | Meaning                                                   |
| ----------------- | ------- | --------------------------------------------------------- |
| `DATABASE_URL`    |         | PostgreSQL connection string                              |
| `PORT`            | `3000`  | Port to listen on                                         |
| `CORS_ORIGINS`    |         | Websites that may call the API, separated by commas       |
| `ADMIN_API_KEY`   |         | At least 32 characters, enables the admin actions         |
| `SEED_DEMO_TRIPS` | `false` | Adds the sample trips and keeps their dates in the future |

## Development

```bash
npm test             # runs on an in-process PostgreSQL, no setup needed
npm run lint
npm run typecheck
npm run db:generate  # writes a migration after a change in src/database/schema.ts
```

Set `TEST_DATABASE_URL` to run the tests on a real PostgreSQL server instead, as CI does. The tests empty that database.

## Licence

[MIT](LICENSE)
