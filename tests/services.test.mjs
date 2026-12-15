// Purpose: Tests validation and business rules for salon services, accounts, sessions, records, and appointments. Protects service-layer behavior.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import prismaPkg from '../dist/generated/prisma/index.js';
import { createAppointmentService } from '../dist/services/appointment.service.js';
import { createAuthService } from '../dist/services/auth.service.js';
import { createBarberService } from '../dist/services/barber.service.js';
import { createClientService } from '../dist/services/client.service.js';
import { createRefreshTokenService } from '../dist/services/refreshToken.service.js';
import { createServiceRecordService } from '../dist/services/serviceRecord.service.js';
import { createServiceService } from '../dist/services/service.service.js';
import { createStaffService } from '../dist/services/staff.service.js';
import { AppError } from '../dist/utils/appError.js';
import { verifyToken } from '../dist/utils/jwt.js';

const { Prisma } = prismaPkg;

async function expectAppError(action, statusCode, message) {
  await assert.rejects(action, (error) => {
    assert.ok(error instanceof AppError);
    assert.equal(error.statusCode, statusCode);
    if (message) assert.equal(error.message, message);
    return true;
  });
}

test('barber service trims names and translates duplicate-name errors', async () => {
  let created;
  const service = createBarberService({
    findAll: async () => [],
    findById: async () => null,
    create: async (data) => (created = data),
    update: async () => ({}),
    remove: async () => undefined,
  });

  await service.createBarber({ name: '  Ada  ' });
  assert.deepEqual(created, { name: 'Ada' });

  const duplicate = createBarberService({
    ...{
      findAll: async () => [],
      findById: async () => null,
      create: async () => { throw { code: 'P2002' }; },
      update: async () => ({}),
      remove: async () => undefined,
    },
  });
  await expectAppError(
    () => duplicate.createBarber({ name: 'Ada' }),
    409,
    'A barber named "Ada" already exists'
  );
});

test('service validation keeps positive prices and bounded whole-minute durations', async () => {
  const created = [];
  const service = createServiceService({
    findAll: async () => [],
    findById: async () => null,
    findManyByIds: async () => [],
    create: async (data) => (created.push(data), data),
    update: async (_id, data) => data,
    remove: async () => undefined,
  });

  await service.createService({ name: 'Fade', defaultPrice: '1500', defaultDurationMinutes: '45' });
  assert.deepEqual(created[0], {
    name: 'Fade',
    defaultPrice: 1500,
    defaultDurationMinutes: 45,
  });
  await expectAppError(
    () => service.createService({ name: 'Free', defaultPrice: 0 }),
    400,
    'defaultPrice must be a positive number'
  );
  await expectAppError(
    () => service.createService({ name: 'Long', defaultPrice: 100, defaultDurationMinutes: 481 }),
    400
  );
});

test('staff creation hashes the password and never returns the hash', async () => {
  let persisted;
  const service = createStaffService({
    create: async (data) => (persisted = { id: 1, ...data }),
    findAll: async () => [],
    findById: async () => null,
    findByEmail: async () => null,
  });

  const created = await service.createStaff({
    name: ' Ada ',
    email: ' ADA@EXAMPLE.COM ',
    password: 'long-password',
    role: 'admin',
  });
  assert.equal(persisted.email, 'ada@example.com');
  assert.notEqual(persisted.passwordHash, 'long-password');
  assert.deepEqual(created, {
    id: 1,
    name: 'Ada',
    email: 'ada@example.com',
    role: 'admin',
  });
  assert.equal('passwordHash' in created, false);
});

test('client login normalizes phone numbers and requires a name for first contact', async () => {
  process.env.JWT_CLIENT_SECRET = 'client-login-test-secret';
  process.env.JWT_CLIENT_EXPIRES_IN = '10m';
  let upsertArguments;
  const service = createClientService(
    {
      findByPhone: async () => null,
      findById: async () => null,
      upsertByPhone: async (phone, name) => {
        upsertArguments = { phone, name };
        return { id: 6, name, phone };
      },
    },
    { issueToken: async () => 'refresh-token' }
  );

  await expectAppError(
    () => service.clientLogin({ phone: '+2348012345678' }),
    400,
    'Name is required for first-time registration'
  );
  const result = await service.clientLogin({ phone: '+2348012345678', name: 'Ada' });
  assert.deepEqual(upsertArguments, { phone: '+2348012345678', name: 'Ada' });
  assert.equal(verifyToken(result.token, process.env.JWT_CLIENT_SECRET).type, 'client');
  assert.equal(result.refreshToken, 'refresh-token');
});

test('staff login uses normalized email and returns a staff JWT without the password hash', async () => {
  process.env.JWT_STAFF_SECRET = 'staff-login-test-secret';
  process.env.JWT_STAFF_EXPIRES_IN = '10m';
  const passwordHash = await import('bcrypt').then(({ default: bcrypt }) =>
    bcrypt.hash('long-password', 4)
  );
  let searchedEmail;
  const service = createAuthService(
    {
      findByEmail: async (email) => {
        searchedEmail = email;
        return { id: 8, name: 'Ada', email, role: 'admin', passwordHash };
      },
      findById: async () => null,
      findAll: async () => [],
      create: async () => ({}),
    },
    { issueToken: async () => 'staff-refresh-token' }
  );

  const result = await service.staffLogin(' ADA@EXAMPLE.COM ', 'long-password');
  assert.equal(searchedEmail, 'ada@example.com');
  assert.equal(verifyToken(result.token, process.env.JWT_STAFF_SECRET).type, 'staff');
  assert.equal(result.staff.id, 8);
  assert.equal('passwordHash' in result.staff, false);
});

test('manual service records default to the current service price', async () => {
  let created;
  const service = createServiceRecordService(
    { findAll: async () => [], findById: async () => null, create: async (data) => (created = data) },
    { findById: async () => ({ id: 2 }) },
    { findById: async () => ({ id: 3, defaultPrice: new Prisma.Decimal('1750.00') }) }
  );

  await service.createRecord({ barberId: 2, serviceId: 3 });
  assert.equal(created.barberId, 2);
  assert.equal(created.serviceId, 3);
  assert.equal(created.amountPaid.toString(), '1750');
});

test('refresh token rotation keeps the session family and hashes persisted tokens', async () => {
  const presentedToken = 'a-long-presented-refresh-token';
  const expiresAt = new Date(Date.now() + 60_000);
  const current = {
    id: 11,
    familyId: 'family-1',
    tokenHash: createHash('sha256').update(presentedToken).digest('hex'),
    type: 'staff',
    subjectId: 9,
    expiresAt,
    revokedAt: null,
    createdAt: new Date(),
  };
  let replacement;
  const service = createRefreshTokenService({
    create: async () => undefined,
    findByTokenHash: async (hash) => hash === current.tokenHash ? current : null,
    rotate: async (_session, data) => (replacement = data, true),
    revokeFamily: async () => undefined,
    revokeToken: async () => undefined,
  });

  const result = await service.rotate(presentedToken, 'staff');
  assert.equal(result.subjectId, 9);
  assert.equal(replacement.familyId, 'family-1');
  assert.equal(replacement.expiresAt, expiresAt);
  assert.notEqual(replacement.tokenHash, result.token);
  assert.equal(
    replacement.tokenHash,
    createHash('sha256').update(result.token).digest('hex')
  );
});

test('refresh replay revokes the token family and returns an authentication error', async () => {
  let familyRevoked = false;
  const service = createRefreshTokenService({
    create: async () => undefined,
    findByTokenHash: async () => ({
      id: 11,
      familyId: 'family-1',
      type: 'staff',
      subjectId: 9,
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: new Date(),
    }),
    rotate: async () => false,
    revokeFamily: async () => { familyRevoked = true; },
    revokeToken: async () => undefined,
  });

  await expectAppError(
    () => service.rotate('a-long-presented-refresh-token', 'staff'),
    401,
    'Invalid or expired refresh token'
  );
  assert.equal(familyRevoked, true);
});

test('appointment booking snapshots prices, duration, and trimmed notes', async () => {
  let booking;
  const services = [
    { id: 3, defaultPrice: new Prisma.Decimal('20.25'), defaultDurationMinutes: 30 },
    { id: 4, defaultPrice: new Prisma.Decimal('12.50'), defaultDurationMinutes: 15 },
  ];
  const service = createAppointmentService(
    { create: async (data) => (booking = data) },
    { findById: async () => ({ id: 2, isActive: true }) },
    { findManyByIds: async () => services }
  );

  await service.createAppointment(7, {
    barberId: 2,
    serviceIds: [3, 4],
    scheduledAt: new Date(Date.now() + 60_000).toISOString(),
    notes: '  Please call on arrival  ',
  });

  assert.equal(booking.clientId, 7);
  assert.equal(booking.totalPrice.toString(), '32.75');
  assert.equal(booking.durationMinutes, 45);
  assert.equal(booking.notes, 'Please call on arrival');
  assert.deepEqual(booking.items.map((item) => item.serviceId), [3, 4]);
  assert.deepEqual(booking.items.map((item) => item.priceAtBooking.toString()), ['20.25', '12.5']);
});

test('appointment completion applies valid adjustments to booked services only', async () => {
  const appointment = {
    id: 15,
    barberId: 2,
    status: 'confirmed',
    totalPrice: new Prisma.Decimal('20.00'),
    services: [{ serviceId: 3, priceAtBooking: new Prisma.Decimal('20.00'), service: { name: 'Fade' } }],
  };
  let completedRecords;
  const service = createAppointmentService(
    {
      findById: async () => appointment,
      completeWithRecords: async (_id, _allowed, records) => (completedRecords = records, { ...appointment, status: 'completed' }),
    },
    {},
    {}
  );

  const result = await service.completeAppointment(15, {
    adjustments: [{ serviceId: 3, amountPaid: 18.5 }],
  });
  assert.equal(result.status, 'completed');
  assert.deepEqual(completedRecords, [{ barberId: 2, serviceId: 3, amountPaid: 18.5 }]);

  await expectAppError(
    () => service.completeAppointment(15, { adjustments: [{ serviceId: 8, amountPaid: 5 }] }),
    400,
    'Service 8 is not part of this appointment'
  );
});
