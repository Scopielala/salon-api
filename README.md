# Salon API

A TypeScript and Express API for salon operations. It tracks barbers, services and revenue records, and supports phone-based client accounts, multi-service appointment bookings, and staff-managed appointment completion.

## Features

- Staff login with short-lived JWT access tokens and rotating refresh tokens.
- Staff role checks for staff-account administration and barber deletion.
- Barber and salon service management, including service prices and default durations.
- Service records that link each rendered service to its barber, service, amount paid, and optional appointment.
- Phone-based client identification and client access tokens.
- Client booking of future appointments with one or more services.
- Booking-time price and duration snapshots, so later service changes do not rewrite existing bookings.
- Staff status updates and appointment completion, which creates one service record per booked service in a database transaction.

## Architecture

The application uses a layered structure:

```text
HTTP request → route/middleware → controller → service → repository → Prisma → PostgreSQL
```

- `src/routes` mounts API endpoints and authentication middleware.
- `src/controllers` handles Express requests and responses.
- `src/services` contains validation and business rules.
- `src/repositories` contains Prisma database operations.
- `src/container.ts` wires repositories, services, and controllers together.
- `src/app.ts` creates the Express application; `src/server.ts` starts the listener.
- `prisma/schema.prisma` and `prisma/migrations` define and evolve the database.

## Technology

- Node.js with TypeScript and ES modules
- Express 5
- PostgreSQL
- Prisma 7 with the PostgreSQL driver adapter
- JWT, bcrypt, and `libphonenumber-js`

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and configure the database and token settings. Set distinct, strong values for `JWT_STAFF_SECRET` and `JWT_CLIENT_SECRET`.

3. Apply database migrations and generate the Prisma client:

   ```bash
   npx prisma migrate dev
   ```

4. Create the initial admin account:

   ```bash
   npx tsx src/scripts/createFirstAdmin.ts "Full Name" admin@example.com "a-long-password"
   ```

   Staff accounts can also be created later through the admin-only staff API.

5. Start the development server:

   ```bash
   npm run dev
   ```

The API listens on `http://localhost:3000` by default. Set `PORT` to use a different port. API endpoints are under `/api/v1`; the database-backed health endpoint is `GET /health`.

## Project commands

- `npm run dev` — run the TypeScript server with `tsx` watch mode.
- `npm run typecheck` — typecheck the application and Prisma CLI configuration.
- `npm run build` — compile to `dist` and copy the generated Prisma client and runtime assets.
- `npm start` — run the production build.
- `npm test` — build and run unit and integration tests. The integration test uses the configured PostgreSQL database for read-only API checks, so apply migrations and configure `.env` first.

## API documentation

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for routes, authentication, request bodies, response examples, and status codes.

## Current limits

- Client accounts are identified by phone number without OTP verification.
- Appointment creation checks the barber and requested services but does not check calendar overlap.
- List endpoints do not currently support pagination.
- Product and inventory tracking are not implemented.
