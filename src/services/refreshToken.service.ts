// Purpose: Issues, rotates, hashes, and revokes refresh tokens. Connects authentication services to refresh-session persistence.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Prisma, RefreshSession } from '../generated/prisma/index.js';
import type { createRefreshSessionRepository } from '../repositories/refreshSession.repository.js';
import { AppError } from '../utils/appError.js';

type RefreshSessionRepository = ReturnType<typeof createRefreshSessionRepository>;
type IdentityType = 'staff' | 'client';

const DEFAULT_REFRESH_TTL_DAYS = 7;

function getRefreshTtlMs(): number {
  const days = Number(process.env.REFRESH_TOKEN_TTL_DAYS || DEFAULT_REFRESH_TTL_DAYS);
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new AppError('REFRESH_TOKEN_TTL_DAYS must be an integer between 1 and 365', 500);
  }
  return days * 24 * 60 * 60 * 1000;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function generateToken(): string {
  return randomBytes(48).toString('base64url');
}

function makeSession({
  token,
  familyId,
  type,
  subjectId,
  expiresAt,
}: {
  token: string;
  familyId: string;
  type: IdentityType;
  subjectId: number;
  expiresAt: Date;
}): Prisma.RefreshSessionCreateInput {
  return {
    familyId,
    tokenHash: hashToken(token),
    type,
    subjectId,
    expiresAt,
  };
}

export function createRefreshTokenService(repository: RefreshSessionRepository) {
  return {
    async issueToken(type: IdentityType, subjectId: number): Promise<string> {
      const token = generateToken();
      const session = makeSession({
        token,
        familyId: randomUUID(),
        type,
        subjectId,
        expiresAt: new Date(Date.now() + getRefreshTtlMs()),
      });
      await repository.create(session);
      return token;
    },

    async rotate(token: unknown, expectedType: IdentityType) {
      if (typeof token !== 'string' || token.length < 8) {
        throw new AppError('Invalid or expired refresh token', 401);
      }

      const current = await repository.findByTokenHash(hashToken(token));
      if (!current || current.type !== expectedType) {
        throw new AppError('Invalid or expired refresh token', 401);
      }

      if (current.revokedAt) {
        await repository.revokeFamily(current.familyId);
        throw new AppError('Invalid or expired refresh token', 401);
      }

      if (current.expiresAt <= new Date()) {
        await repository.revokeFamily(current.familyId);
        throw new AppError('Invalid or expired refresh token', 401);
      }

      const replacementToken = generateToken();
      const replacement = makeSession({
        token: replacementToken,
        familyId: current.familyId,
        type: expectedType,
        subjectId: current.subjectId,
        expiresAt: current.expiresAt,
      });
      const rotated = await repository.rotate(current, replacement);

      if (!rotated) {
        await repository.revokeFamily(current.familyId);
        throw new AppError('Invalid or expired refresh token', 401);
      }

      return { token: replacementToken, subjectId: current.subjectId };
    },

    async revoke(token: unknown, expectedType: IdentityType): Promise<void> {
      if (typeof token !== 'string' || token.length < 8) return;
      await repository.revokeToken(hashToken(token), expectedType);
    },
  };
}
