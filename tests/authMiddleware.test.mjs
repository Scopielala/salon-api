// Purpose: Tests JWT type, expiry, and role checks. Protects staff and client route authorization.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  requireClientAuth,
  requireRole,
  requireStaffAuth,
} from '../dist/middleware/auth.middleware.js';
import { signToken } from '../dist/utils/jwt.js';

const staffSecret = 'test-staff-secret';
const clientSecret = 'test-client-secret';
process.env.JWT_STAFF_SECRET = staffSecret;
process.env.JWT_CLIENT_SECRET = clientSecret;

function invoke(middleware, authorization) {
  const req = { headers: {} };
  if (authorization !== undefined) {
    req.headers.authorization = authorization;
  }

  let error;
  let nextCalled = false;
  middleware(req, {}, (nextError) => {
    nextCalled = true;
    error = nextError;
  });
  return { req, error, nextCalled };
}

function token(payload, secret) {
  return signToken(payload, secret, '1m');
}

test('staff authentication rejects a missing bearer token', () => {
  const result = invoke(requireStaffAuth);

  assert.equal(result.error.statusCode, 401);
  assert.equal(result.error.message, 'Authentication required');
});

test('staff authentication attaches valid staff claims', () => {
  const staffToken = token({ id: 12, role: 'admin', type: 'staff' }, staffSecret);
  const result = invoke(requireStaffAuth, `Bearer ${staffToken}`);

  assert.equal(result.nextCalled, true);
  assert.equal(result.error, undefined);
  assert.equal(result.req.staff.id, 12);
  assert.equal(result.req.staff.role, 'admin');
  assert.equal(result.req.staff.type, 'staff');
});

test('staff authentication rejects a client token', () => {
  const clientToken = token({ id: 4, type: 'client' }, staffSecret);
  const result = invoke(requireStaffAuth, `Bearer ${clientToken}`);

  assert.equal(result.error.statusCode, 401);
  assert.equal(result.error.message, 'Invalid token type for this route');
});

test('client authentication attaches valid client claims', () => {
  const clientToken = token({ id: 4, type: 'client' }, clientSecret);
  const result = invoke(requireClientAuth, `Bearer ${clientToken}`);

  assert.equal(result.nextCalled, true);
  assert.equal(result.error, undefined);
  assert.equal(result.req.client.id, 4);
  assert.equal(result.req.client.type, 'client');
});

test('role middleware rejects staff without an allowed role', () => {
  const staffToken = token({ id: 12, role: 'staff', type: 'staff' }, staffSecret);
  const authenticated = invoke(requireStaffAuth, `Bearer ${staffToken}`);
  const req = { staff: authenticated.req.staff };
  let error;

  requireRole('admin')(req, {}, (nextError) => {
    error = nextError;
  });

  assert.equal(error.statusCode, 403);
  assert.equal(error.message, 'Not authorized for this action');
});

test('authentication rejects an expired token', () => {
  const expiredToken = signToken(
    { id: 12, role: 'admin', type: 'staff' },
    staffSecret,
    -1
  );
  const result = invoke(requireStaffAuth, `Bearer ${expiredToken}`);

  assert.equal(result.error.statusCode, 401);
  assert.equal(result.error.message, 'Invalid or expired token');
});
