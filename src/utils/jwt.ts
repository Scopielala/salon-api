// Purpose: Signs and verifies JWTs with the supplied secret and expiration. Shared by authentication services and middleware.
import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken';

export function signToken(
  payload: object,
  secret: string | undefined,
  expiresIn?: string | number
): string {
  if (secret === undefined) {
    throw new Error('JWT signing secret is not configured');
  }

  // Environment-provided strings are validated by jsonwebtoken at runtime.
  const options: SignOptions = expiresIn === undefined
    ? {}
    : { expiresIn: expiresIn as NonNullable<SignOptions['expiresIn']> };
  return jwt.sign(payload, secret, options);
}

export function verifyToken(
  token: string,
  secret: string | undefined
): string | JwtPayload {
  if (secret === undefined) {
    throw new Error('JWT verification secret is not configured');
  }

  return jwt.verify(token, secret);
}
