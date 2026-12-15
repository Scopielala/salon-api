// Purpose: Tests controller response codes, payload forwarding, and error propagation. Protects the HTTP-to-service boundary.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createAppointmentController } from '../dist/controllers/appointment.controller.js';
import { createBarberController } from '../dist/controllers/barber.controller.js';
import { createClientController } from '../dist/controllers/client.controller.js';
import { AppError } from '../dist/utils/appError.js';

function dispatch(handler, req) {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      body: undefined,
      status(statusCode) {
        this.statusCode = statusCode;
        return this;
      },
      json(body) {
        this.body = body;
        resolve({ statusCode: this.statusCode, body });
        return this;
      },
      send(body) {
        this.body = body;
        resolve({ statusCode: this.statusCode, body });
        return this;
      },
      end() {
        resolve({ statusCode: this.statusCode, body: undefined });
      },
    };

    handler(req, res, reject);
  });
}

test('barber controller preserves create status and response body', async () => {
  const barber = { id: 2, name: 'Ada' };
  const controller = createBarberController({
    getAllBarbers: async () => [barber],
    getBarberById: async () => barber,
    createBarber: async (data) => ({ id: 3, ...data }),
    updateBarber: async () => barber,
    deleteBarber: async () => undefined,
  });

  const result = await dispatch(controller.create, { body: { name: 'Ada' } });
  assert.equal(result.statusCode, 201);
  assert.deepEqual(result.body, { id: 3, name: 'Ada' });
});

test('controller forwards service errors through catchAsync', async () => {
  const expectedError = new AppError('Barber with id 44 not found', 404);
  const controller = createBarberController({
    getAllBarbers: async () => [],
    getBarberById: async () => { throw expectedError; },
    createBarber: async () => ({}),
    updateBarber: async () => ({}),
    deleteBarber: async () => undefined,
  });

  await assert.rejects(
    dispatch(controller.getById, { params: { id: '44' } }),
    (error) => error === expectedError
  );
});

test('appointment controller scopes a booking to the authenticated client', async () => {
  let receivedClientId;
  const appointment = { id: 19, clientId: 7 };
  const controller = createAppointmentController({
    createAppointment: async (clientId, _data) => (receivedClientId = clientId, appointment),
    getMyAppointments: async () => [],
    getAllAppointments: async () => [],
    updateStatus: async () => appointment,
    getCompletionDraft: async () => ({}),
    completeAppointment: async () => appointment,
  });

  const result = await dispatch(controller.create, {
    client: { id: 7, type: 'client' },
    body: { barberId: 2, serviceIds: [3], scheduledAt: '2030-01-01T10:00:00Z' },
  });
  assert.equal(receivedClientId, 7);
  assert.equal(result.statusCode, 201);
  assert.equal(result.body, appointment);
});

test('client login controller keeps the established 200 response', async () => {
  const resultBody = { token: 'access', refreshToken: 'refresh', client: { id: 5 } };
  const controller = createClientController({
    clientLogin: async () => resultBody,
    refreshClient: async () => resultBody,
    logoutClient: async () => undefined,
    getProfile: async () => ({ id: 5 }),
  });

  const result = await dispatch(controller.clientLogIn, { body: { phone: '+2348012345678' } });
  assert.equal(result.statusCode, 200);
  assert.equal(result.body, resultBody);
});
