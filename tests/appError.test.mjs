// Purpose: Tests AppError properties and async error forwarding. Protects the shared error-handling foundation.
import assert from 'node:assert/strict';
import test from 'node:test';
import { catchAsync } from '../dist/utils/catchAsync.js';
import { AppError } from '../dist/utils/appError.js';

test('AppError retains its HTTP status and operational marker', () => {
  const error = new AppError('Authentication required', 401);

  assert.equal(error.message, 'Authentication required');
  assert.equal(error.statusCode, 401);
  assert.equal(error.isOperational, true);
  assert.equal(error.name, 'AppError');
  assert.ok(error instanceof Error);
});

test('catchAsync forwards rejected handler errors to Express', async () => {
  const expectedError = new Error('handler failed');
  let receivedError;

  const finished = new Promise((resolve) => {
    const next = (error) => {
      receivedError = error;
      resolve();
    };
    const handler = catchAsync(async () => {
      throw expectedError;
    });

    handler({}, {}, next);
  });

  await finished;
  assert.equal(receivedError, expectedError);
});
