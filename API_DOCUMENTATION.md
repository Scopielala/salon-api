# Salon API — API Documentation

## Base URLs

Versioned endpoints use `http://localhost:3000/api/v1` by default. The health endpoint is unversioned at `http://localhost:3000/health`.

All requests with JSON bodies should use `Content-Type: application/json`.

## Authentication and access

Staff and clients are separate identity types. Send access tokens as:

```http
Authorization: Bearer <access-token>
```

- Staff access tokens use `JWT_STAFF_SECRET` and carry a `type: "staff"` claim.
- Client access tokens use `JWT_CLIENT_SECRET` and carry a `type: "client"` claim.
- Access-token expiry is configured by `JWT_STAFF_EXPIRES_IN` and `JWT_CLIENT_EXPIRES_IN` (the example environment uses `15m`).
- Refresh tokens are opaque random values. Only their hashes are stored. Their lifetime is `REFRESH_TOKEN_TTL_DAYS`, defaulting to 7 days.
- Refresh tokens rotate on refresh. Reuse of a revoked or expired token invalidates its token family.

| Route group | Access |
|---|---|
| `/auth/staff/*` | Public login, refresh, and logout endpoints |
| `/public/clients/login`, `/refresh`, `/logout` | Public; client identity is based on phone number |
| `/public/clients/profile` | Client access token |
| `/public/appointments/*` | Client access token |
| `/barbers/*`, `/services/*`, `/service-records/*` | Staff access token |
| `DELETE /barbers/:id` | Admin staff token |
| `/staff/*` | Admin staff token |
| `/appointments/*` | Staff access token |

Service deletion currently requires staff authentication but has no additional admin-only route check.

## Responses and errors

Successful resource responses are returned directly as JSON. Delete and logout operations return `204 No Content` with an empty body. Prisma `Decimal` values, such as prices and amounts, serialize as strings to preserve decimal precision.

Errors use this shape:

```json
{ "error": "Barber with id 47 not found" }
```

Common status codes:

| Code | Meaning |
|---|---|
| `200` | Request succeeded |
| `201` | Resource created |
| `204` | Request succeeded with no response body |
| `400` | Invalid input, malformed JSON, or invalid URL ID |
| `401` | Authentication is missing, invalid, expired, or the wrong token type |
| `403` | Authenticated staff member does not have the required role |
| `404` | Resource or route was not found |
| `409` | Conflict, invalid appointment state, duplicate name, or referenced data prevents deletion |
| `500` | Unexpected server error; the response message is generic |

## Staff authentication

### `POST /auth/staff/login`

Authenticate with email and password.

**Request**

```json
{ "email": "admin@example.com", "password": "a-long-password" }
```

**Response `200`**

```json
{
  "token": "<staff-access-token>",
  "refreshToken": "<opaque-refresh-token>",
  "staff": { "id": 1, "name": "Ada", "email": "admin@example.com", "role": "admin" }
}
```

Invalid or missing credentials return `400` or `401` respectively. An incorrect email or password returns the same `401` message.

### `POST /auth/staff/refresh`

Exchange a refresh token for a new access token and rotated refresh token.

```json
{ "refreshToken": "<opaque-refresh-token>" }
```

**Response `200`**

```json
{ "token": "<new-staff-access-token>", "refreshToken": "<new-opaque-refresh-token>" }
```

An invalid, expired, reused, or wrong-type refresh token returns `401`.

### `POST /auth/staff/logout`

Revoke the supplied refresh token. Returns `204` with an empty body.

```json
{ "refreshToken": "<opaque-refresh-token>" }
```

## Barbers

All barber routes require staff authentication. Deleting a barber also requires the `admin` role.

### `GET /barbers`

List barbers ordered by name.

### `GET /barbers/:id`

Get one barber. Returns `404` if the ID does not exist.

### `POST /barbers`

Create a barber.

```json
{ "name": "Ada" }
```

Returns `201`. The name is trimmed and must be unique; missing or empty names return `400`, duplicate names return `409`.

### `PUT /barbers/:id`

Update the supplied fields. For example:

```json
{ "name": "Ada Okafor", "isActive": false }
```

The name must not be empty. Returns `404` for an unknown ID and `409` for a duplicate name.

### `DELETE /barbers/:id`

Delete a barber. Returns `204`; returns `409` if the barber is referenced by service records or appointments. Deactivate a barber instead when their history must be retained.

**Barber response**

```json
{ "id": 1, "name": "Ada", "isActive": true, "createdAt": "2026-09-15T10:00:00.000Z" }
```

## Services

All service routes require staff authentication.

### `GET /services`

List services ordered by name.

### `GET /services/:id`

Get one service. Returns `404` if the ID does not exist.

### `POST /services`

Create a service.

```json
{ "name": "Haircut", "defaultPrice": 1500, "defaultDurationMinutes": 30 }
```

`defaultDurationMinutes` is optional and defaults to `30`. Price must be positive; duration must be a whole number from `1` to `480`. Name must be non-empty and unique. Returns `201`, `400`, or `409` as appropriate.

### `PUT /services/:id`

Update one or more service fields:

```json
{ "name": "Premium Haircut", "defaultPrice": 2000, "defaultDurationMinutes": 45 }
```

Updates affect future bookings. Appointments keep their booking-time price and duration snapshots. Returns `404` for an unknown ID and `409` for a duplicate name.

### `DELETE /services/:id`

Delete a service. Returns `204`; returns `409` if it is referenced by service records or appointments.

**Service response**

```json
{
  "id": 1,
  "name": "Haircut",
  "defaultPrice": "1500.00",
  "defaultDurationMinutes": 30,
  "createdAt": "2026-09-15T10:00:00.000Z"
}
```

## Service records

All service-record routes require staff authentication. Each record represents one service actually rendered.

### `GET /service-records`

List all records, newest first. Each item includes its related barber and service.

### `GET /service-records/:id`

Get one record with related barber and service. Returns `404` if it does not exist.

### `POST /service-records`

Create a record. `amountPaid` is optional; if omitted, the service’s current `defaultPrice` is used.

```json
{ "barberId": 1, "serviceId": 1, "amountPaid": 1500 }
```

Returns `201`. IDs must be integers referring to existing resources. A supplied amount must be positive. Invalid fields return `400`; missing barber/service records return `404`.

### `PUT /service-records/:id`

Update the supplied fields:

```json
{ "barberId": 1, "serviceId": 2, "amountPaid": 1800 }
```

A supplied amount must be positive. Returns `404` if the record or a referenced barber/service does not exist.

### `DELETE /service-records/:id`

Delete a record. Returns `204`, or `404` if it does not exist.

**Service-record response**

```json
{
  "id": 4,
  "barberId": 1,
  "serviceId": 1,
  "amountPaid": "1500.00",
  "appointmentId": null,
  "createdAt": "2026-09-15T14:00:00.000Z",
  "barber": { "id": 1, "name": "Ada", "isActive": true },
  "service": { "id": 1, "name": "Haircut", "defaultPrice": "1500.00", "defaultDurationMinutes": 30 }
}
```

## Staff administration

These endpoints require an admin staff token.

### `GET /staff`

List staff accounts. Password hashes are not included in responses.

### `POST /staff`

Create a staff account.

```json
{
  "name": "Sam",
  "email": "sam@example.com",
  "password": "a-long-password",
  "role": "staff"
}
```

`role` is optional; only the exact value `admin` creates an admin, while other values default to `staff`. Passwords must be at least eight characters. Returns `201`; invalid input returns `400`, duplicate email returns `409`.

## Client identity and profile

### `POST /public/clients/login`

Identify or register a client by international phone number. A name is required on first contact. Existing client details are not changed by repeat logins. There is no password or OTP verification in the current implementation.

```json
{ "phone": "+2348012345678", "name": "Ada" }
```

**Response `200`**

```json
{
  "token": "<client-access-token>",
  "refreshToken": "<opaque-refresh-token>",
  "client": { "id": 12, "name": "Ada", "phone": "+2348012345678", "createdAt": "2026-09-15T10:00:00.000Z" }
}
```

The phone number is normalized to E.164. Invalid phone numbers or a missing first-contact name return `400`.

### `POST /public/clients/refresh`

Exchange a client refresh token for a new access token and rotated refresh token. Request and response use the same `refreshToken` fields as the staff refresh endpoint. Invalid or expired tokens return `401`.

### `POST /public/clients/logout`

Revoke the client refresh token. Returns `204` with an empty body.

### `GET /public/clients/profile`

Requires a client access token. Returns the authenticated client’s profile or `404` if the client no longer exists.

## Client appointments

Both client appointment endpoints require a client access token. A client can only list appointments belonging to their own client ID.

### `POST /public/appointments`

Book a future appointment with one or more services.

```json
{
  "barberId": 1,
  "serviceIds": [1, 2],
  "scheduledAt": "2030-06-10T10:00:00.000Z",
  "notes": "Please call on arrival"
}
```

`notes` is optional and limited to 500 characters. The barber must exist and be active; every service ID must exist. The API snapshots each service’s current price and duration and calculates the appointment totals at booking time. Returns `201` with the appointment and related client, barber, and services. Invalid fields return `400`; missing barber/services return `404`.

### `GET /public/appointments`

List the authenticated client’s appointments in scheduled-time order.

## Staff appointments

All `/appointments` routes require staff authentication.

### `GET /appointments`

List all appointments in scheduled-time order.

### `PUT /appointments/:id`

Set a staff-managed status. Allowed values are `confirmed`, `in_progress`, `cancelled`, and `no_show`. `completed` is only set by the completion endpoint.

```json
{ "status": "cancelled", "cancellationReason": "Client requested a new date" }
```

Cancellation records a timestamp and optional reason. Completed appointments cannot be changed. Returns `400` for an unsupported status, `404` for a missing appointment, and `409` if attempting to change a completed appointment.

### `GET /appointments/:id/completion-draft`

Preview the service records that would be created when an appointment is completed. Only `confirmed` and `in_progress` appointments can be previewed. The response contains `appointmentId`, `barberId`, `totalPrice`, and `records` with `serviceId`, `serviceName`, and the booking-time `amountPaid`. This endpoint does not write to the database.

### `POST /appointments/:id/complete`

Complete a confirmed or in-progress appointment. Optionally override the paid amount for booked services:

```json
{
  "adjustments": [
    { "serviceId": 1, "amountPaid": 1400 },
    { "serviceId": 2, "amountPaid": 900 }
  ]
}
```

The body may be empty to use all booking-time prices. Adjustments must be an array, may contain each booked service at most once, must reference a service on this appointment, and must use positive amounts. Completion updates the appointment and creates one service record per booked service in a single transaction. Returns the completed appointment with its service records. Invalid adjustments return `400`; an appointment in the wrong state or concurrently completed returns `409`.

**Appointment response fields** include `id`, `clientId`, `barberId`, `scheduledAt`, `durationMinutes`, `totalPrice`, `status`, `cancellationReason`, `cancelledAt`, `notes`, `completedAt`, `createdAt`, and `updatedAt`. The response also includes `client`, `barber`, `services` (each with its booking-time price and related service), and `serviceRecords`.

## Appointment statuses

The database enum contains `pending`, `confirmed`, `in_progress`, `completed`, `cancelled`, and `no_show`. New appointments start as `pending`. Staff may set `confirmed`, `in_progress`, `cancelled`, or `no_show`; only the completion workflow sets `completed`. Completion is allowed from `confirmed` or `in_progress` only.

## Health check

### `GET /health`

Unversioned and unauthenticated. Performs database counts and returns:

```json
{ "status": "ok", "barbers": 3 }
```

A successful response indicates the app can reach PostgreSQL.
