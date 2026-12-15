// Purpose: Tests versioned route mounts and all declared endpoint paths with test controllers. Protects API access boundaries and routing.
import assert from 'node:assert/strict';
import express from 'express';
import test from 'node:test';
import { container } from '../dist/container.js';
import { createV1Router } from '../dist/routes/v1/index.js';
import { signToken } from '../dist/utils/jwt.js';

const staffSecret = 'route-test-staff-secret';
const clientSecret = 'route-test-client-secret';

function ok(_req, res) {
  res.json({ reached: true });
}

function createTestApp() {
  const controller = {
    getAll: ok,
    getById: ok,
    create: ok,
    update: ok,
    remove: ok,
    listAll: ok,
    updateStatus: ok,
    completionDraft: ok,
    complete: ok,
    listMine: ok,
    staffLogin: ok,
    staffRefresh: ok,
    staffLogout: ok,
    clientLogIn: ok,
    clientRefresh: ok,
    clientLogout: ok,
    getProfile: ok,
  };
  const app = express();
  app.use(express.json());
  app.use('/api/v1', createV1Router({
    barberController: controller,
    serviceController: controller,
    serviceRecordController: controller,
    authController: controller,
    staffController: controller,
    clientController: controller,
    appointmentController: controller,
  }));
  app.use((error, _req, res, _next) => {
    res.status(error.statusCode ?? 500).json({ error: error.message });
  });
  return app;
}

test('dependency container constructs every resource controller', () => {
  assert.deepEqual(Object.keys(container).sort(), [
    'appointmentController',
    'authController',
    'barberController',
    'clientController',
    'serviceController',
    'serviceRecordController',
    'staffController',
  ]);
});

test('versioned routes retain public and staff/client/admin access boundaries', async (t) => {
  process.env.JWT_STAFF_SECRET = staffSecret;
  process.env.JWT_CLIENT_SECRET = clientSecret;
  const server = createTestApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}/api/v1`;
  const staffToken = signToken({ id: 1, role: 'staff', type: 'staff' }, staffSecret, '1m');
  const adminToken = signToken({ id: 2, role: 'admin', type: 'staff' }, staffSecret, '1m');
  const clientToken = signToken({ id: 3, type: 'client' }, clientSecret, '1m');

  const publicLogin = await fetch(`${baseUrl}/auth/staff/login`, { method: 'POST' });
  assert.equal(publicLogin.status, 200);

  const publicClientLogin = await fetch(`${baseUrl}/public/clients/login`, { method: 'POST' });
  assert.equal(publicClientLogin.status, 200);

  const protectedBarbers = await fetch(`${baseUrl}/barbers`);
  assert.equal(protectedBarbers.status, 401);

  const staffBarbers = await fetch(`${baseUrl}/barbers`, {
    headers: { authorization: `Bearer ${staffToken}` },
  });
  assert.equal(staffBarbers.status, 200);

  const staffManagementDenied = await fetch(`${baseUrl}/staff`, {
    headers: { authorization: `Bearer ${staffToken}` },
  });
  assert.equal(staffManagementDenied.status, 403);

  const adminStaffList = await fetch(`${baseUrl}/staff`, {
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminStaffList.status, 200);

  const clientAppointmentsDenied = await fetch(`${baseUrl}/public/appointments`);
  assert.equal(clientAppointmentsDenied.status, 401);

  const clientAppointments = await fetch(`${baseUrl}/public/appointments`, {
    headers: { authorization: `Bearer ${clientToken}` },
  });
  assert.equal(clientAppointments.status, 200);

  const clientProfile = await fetch(`${baseUrl}/public/clients/profile`, {
    headers: { authorization: `Bearer ${clientToken}` },
  });
  assert.equal(clientProfile.status, 200);
});

test('all current versioned endpoint methods and paths dispatch', async (t) => {
  process.env.JWT_STAFF_SECRET = staffSecret;
  process.env.JWT_CLIENT_SECRET = clientSecret;
  const server = createTestApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}/api/v1`;
  const staffToken = signToken({ id: 1, role: 'staff', type: 'staff' }, staffSecret, '1m');
  const adminToken = signToken({ id: 2, role: 'admin', type: 'staff' }, staffSecret, '1m');
  const clientToken = signToken({ id: 3, type: 'client' }, clientSecret, '1m');
  const staff = { authorization: `Bearer ${staffToken}` };
  const admin = { authorization: `Bearer ${adminToken}` };
  const client = { authorization: `Bearer ${clientToken}` };
  const endpoints = [
    ['POST', '/auth/staff/login'],
    ['POST', '/auth/staff/refresh'],
    ['POST', '/auth/staff/logout'],
    ['GET', '/barbers', staff],
    ['GET', '/barbers/1', staff],
    ['POST', '/barbers', staff],
    ['PUT', '/barbers/1', staff],
    ['DELETE', '/barbers/1', admin],
    ['GET', '/services', staff],
    ['GET', '/services/1', staff],
    ['POST', '/services', staff],
    ['PUT', '/services/1', staff],
    ['DELETE', '/services/1', staff],
    ['GET', '/service-records', staff],
    ['GET', '/service-records/1', staff],
    ['POST', '/service-records', staff],
    ['PUT', '/service-records/1', staff],
    ['DELETE', '/service-records/1', staff],
    ['POST', '/staff', admin],
    ['GET', '/staff', admin],
    ['POST', '/public/clients/login'],
    ['POST', '/public/clients/refresh'],
    ['POST', '/public/clients/logout'],
    ['GET', '/public/clients/profile', client],
    ['GET', '/appointments', staff],
    ['PUT', '/appointments/1', staff],
    ['GET', '/appointments/1/completion-draft', staff],
    ['POST', '/appointments/1/complete', staff],
    ['POST', '/public/appointments', client],
    ['GET', '/public/appointments', client],
  ];

  for (const [method, path, authorization] of endpoints) {
    const headers = { ...(authorization ?? {}) };
    const options = { method, headers };
    if (method === 'POST' || method === 'PUT') {
      headers['content-type'] = 'application/json';
      options.body = '{}';
    }
    const response = await fetch(`${baseUrl}${path}`, options);
    assert.equal(response.status, 200, `${method} ${path} should dispatch`);
    assert.deepEqual(await response.json(), { reached: true }, `${method} ${path} response`);
  }
});
