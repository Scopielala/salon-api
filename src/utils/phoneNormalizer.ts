// Purpose: Validates and normalizes phone numbers to E.164. Shared by client identification logic.
import { parsePhoneNumberFromString } from 'libphonenumber-js/max';

// The caller supplies an international number; output is normalized to E.164.
export function normalizePhoneNumber(phoneNumber: unknown): string | null {
  if (typeof phoneNumber !== 'string') {
    return null;
  }

  const normalizedNumber = parsePhoneNumberFromString(phoneNumber);
  if (!normalizedNumber || !normalizedNumber.isValid()) {
    return null;
  }

  return normalizedNumber.number;
}
