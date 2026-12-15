// Purpose: Exercises the compiled app against configured PostgreSQL using read-only endpoints. Verifies production-style routing, authentication, Prisma reads, and response shape.
import assert from 'node:assert/strict';
import test from 'node:test';

process.env.JWT_STAFF_SECRET = 'database-integration-staff-secret';
process.env.JWT_CLIENT_SECRET = 'database-integration-client-secret';

const [{ default: app }, { signToken }] = await Promise.all([
  import('../dist/app.js'),
  import('../dist/utils/jwt.js'),
]);

test('compiled API serves read-only Prisma-backed endpoints', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const staffToken = signToken({ id: 1, role: 'admin', type: 'staff' }, process.env.JWT_STAFF_SECRET, '1m');
  const clientToken = signToken({ id: 1, type: 'client' }, process.env.JWT_CLIENT_SECRET, '1m');

  const healthResponse = await fetch(`${baseUrl}/health`);
  assert.equal(healthResponse.status, 200);
  const health = await healthResponse.json();
  assert.equal(health.status, 'ok');
  assert.equal(typeof health.barbers, 'number');
  assert.deepEqual(Object.keys(health).sort(), ['barbers', 'status']);

  for (const resource of ['barbers', 'services', 'service-records', 'appointments', 'staff']) {
    const response = await fetch(`${baseUrl}/api/v1/${resource}`, {
      headers: { authorization: `Bearer ${staffToken}` },
    });
    assert.equal(response.status, 200, `GET /api/v1/${resource}`);
    const rows = await response.json();
    assert.ok(Array.isArray(rows), `GET /api/v1/${resource} returns a list`);
    if (resource === 'staff') {
      assert.equal(rows.some((staff) => 'passwordHash' in staff), false);
    }
  }

  const clientAppointments = await fetch(`${baseUrl}/api/v1/public/appointments`, {
    headers: { authorization: `Bearer ${clientToken}` },
  });
  assert.equal(clientAppointments.status, 200);
  assert.ok(Array.isArray(await clientAppointments.json()));
});
