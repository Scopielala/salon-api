// Purpose: Tests phone-number normalization for valid and invalid inputs. Protects the client identity utility.
import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizePhoneNumber } from '../dist/utils/phoneNormalizer.js';

test('phone normalizer returns valid phone numbers in E.164 format', () => {
  assert.equal(normalizePhoneNumber('+2348012345678'), '+2348012345678');
});

test('phone normalizer returns null for invalid or missing input', () => {
  assert.equal(normalizePhoneNumber('not a phone number'), null);
  assert.equal(normalizePhoneNumber(undefined), null);
  assert.equal(normalizePhoneNumber(null), null);
});
