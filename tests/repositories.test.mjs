// Purpose: Tests Prisma query arguments and transaction guards with fakes. Protects repository persistence behavior without mutating the database.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createAppointmentRepository } from '../dist/repositories/appointment.repository.js';
import { createBarberRepository } from '../dist/repositories/barber.repository.js';
import { createClientRepository } from '../dist/repositories/client.repository.js';
import { createRefreshSessionRepository } from '../dist/repositories/refreshSession.repository.js';
import { createServiceRecordRepository } from '../dist/repositories/serviceRecord.repository.js';
import { createServiceRepository } from '../dist/repositories/service.repository.js';
import { createStaffRepository } from '../dist/repositories/staff.repository.js';
import prisma from '../dist/config/prisma.js';

test('Prisma configuration exports a client with model delegates', () => {
  assert.ok(prisma.barber);
  assert.ok(prisma.appointment);
  assert.ok(prisma.refreshSession);
});

test('barber repository preserves sort and CRUD query arguments', async () => {
  const calls = [];
  const barber = { id: 2, name: 'Ada' };
  const db = {
    barber: {
      findMany: async (args) => (calls.push(['findMany', args]), [barber]),
      findUnique: async (args) => (calls.push(['findUnique', args]), barber),
      create: async (args) => (calls.push(['create', args]), barber),
      update: async (args) => (calls.push(['update', args]), barber),
      delete: async (args) => (calls.push(['delete', args]), barber),
    },
  };
  const repository = createBarberRepository(db);

  assert.deepEqual(await repository.findAll(), [barber]);
  await repository.findById(2);
  await repository.create({ name: 'Ada' });
  await repository.update(2, { isActive: false });
  await repository.remove(2);
  assert.deepEqual(calls[0], ['findMany', { orderBy: { name: 'asc' } }]);
  assert.deepEqual(calls[1], ['findUnique', { where: { id: 2 } }]);
  assert.deepEqual(calls[2], ['create', { data: { name: 'Ada' } }]);
  assert.deepEqual(calls[3], ['update', { where: { id: 2 }, data: { isActive: false } }]);
  assert.deepEqual(calls[4], ['delete', { where: { id: 2 } }]);
});

test('service repository forwards multi-id lookups and CRUD arguments', async () => {
  const calls = [];
  const db = {
    service: {
      findMany: async (args) => (calls.push(args), []),
      findUnique: async (args) => (calls.push(args), null),
      create: async (args) => (calls.push(args), {}),
      update: async (args) => (calls.push(args), {}),
      delete: async (args) => (calls.push(args), {}),
    },
  };
  const repository = createServiceRepository(db);

  await repository.findManyByIds([3, 5]);
  await repository.update(3, { defaultPrice: 2000 });
  assert.deepEqual(calls[0], { where: { id: { in: [3, 5] } } });
  assert.deepEqual(calls[1], { where: { id: 3 }, data: { defaultPrice: 2000 } });
});

test('staff repository looks up by normalized email and sorts staff by name', async () => {
  const calls = [];
  const db = {
    staff: {
      findUnique: async (args) => (calls.push(args), null),
      findMany: async (args) => (calls.push(args), []),
      create: async (args) => (calls.push(args), {}),
    },
  };
  const repository = createStaffRepository(db);

  await repository.findByEmail('staff@example.com');
  await repository.findAll();
  assert.deepEqual(calls[0], { where: { email: 'staff@example.com' } });
  assert.deepEqual(calls[1], { orderBy: { name: 'asc' } });
});

test('client upsert keeps existing client data unchanged', async () => {
  let received;
  const repository = createClientRepository({
    client: {
      upsert: async (args) => (received = args),
      findUnique: async () => null,
    },
  });

  await repository.upsertByPhone('+2348000000000', 'Ada');
  assert.deepEqual(received, {
    where: { phone: '+2348000000000' },
    update: {},
    create: { phone: '+2348000000000', name: 'Ada' },
  });
});

test('service record queries include related barber and service', async () => {
  let received;
  const repository = createServiceRecordRepository({
    serviceRecord: {
      findMany: async (args) => (received = args, []),
      findUnique: async (args) => (received = args, null),
    },
  });

  await repository.findAll();
  assert.deepEqual(received, {
    include: { barber: true, service: true },
    orderBy: { createdAt: 'desc' },
  });
  await repository.findById(7);
  assert.deepEqual(received, {
    where: { id: 7 },
    include: { barber: true, service: true },
  });
});

test('refresh rotation creates the replacement only after claiming the old session', async () => {
  const order = [];
  const tx = {
    refreshSession: {
      updateMany: async (args) => (order.push(['claim', args]), { count: 1 }),
      create: async (args) => (order.push(['create', args]), {}),
    },
  };
  const repository = createRefreshSessionRepository({
    $transaction: async (callback) => callback(tx),
  });
  const session = { id: 9 };
  const replacement = { tokenHash: 'replacement-hash' };

  assert.equal(await repository.rotate(session, replacement), true);
  assert.equal(order[0][0], 'claim');
  assert.equal(order[1][0], 'create');
  assert.deepEqual(order[1][1], { data: replacement });
});

test('appointment completion skips records if its conditional status update loses', async () => {
  let createdRecords = false;
  const tx = {
    appointment: {
      updateMany: async () => ({ count: 0 }),
    },
    serviceRecord: {
      createMany: async () => { createdRecords = true; },
    },
  };
  const repository = createAppointmentRepository({
    $transaction: async (callback) => callback(tx),
  });

  const result = await repository.completeWithRecords(5, ['confirmed'], []);
  assert.equal(result, null);
  assert.equal(createdRecords, false);
});

test('appointment completion writes records and returns the updated appointment', async () => {
  const calls = [];
  const appointment = { id: 5, status: 'completed' };
  const tx = {
    appointment: {
      updateMany: async (args) => (calls.push(['updateMany', args]), { count: 1 }),
      findUnique: async (args) => (calls.push(['findUnique', args]), appointment),
    },
    serviceRecord: {
      createMany: async (args) => calls.push(['createMany', args]),
    },
  };
  const repository = createAppointmentRepository({
    $transaction: async (callback) => callback(tx),
  });
  const record = { barberId: 2, serviceId: 3, amountPaid: 1500 };

  assert.equal(await repository.completeWithRecords(5, ['confirmed'], [record]), appointment);
  assert.equal(calls[0][0], 'updateMany');
  assert.deepEqual(calls[1], ['createMany', { data: [{ ...record, appointmentId: 5 }] }]);
  assert.equal(calls[2][0], 'findUnique');
});
