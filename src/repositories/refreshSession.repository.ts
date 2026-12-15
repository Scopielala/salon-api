// Purpose: Persists, rotates, and revokes refresh sessions. Connects refresh-token services to PostgreSQL transactions.
import type { Prisma, PrismaClient, RefreshSession } from '../generated/prisma/index.js';

export function createRefreshSessionRepository(prisma: PrismaClient) {
  return {
    create(data: Prisma.RefreshSessionCreateInput) {
      return prisma.refreshSession.create({ data });
    },

    findByTokenHash(tokenHash: string) {
      return prisma.refreshSession.findUnique({ where: { tokenHash } });
    },

    async rotate(currentSession: RefreshSession, replacement: Prisma.RefreshSessionCreateInput) {
      return prisma.$transaction(async (tx) => {
        const claimed = await tx.refreshSession.updateMany({
          where: { id: currentSession.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });

        if (claimed.count !== 1) return false;

        await tx.refreshSession.create({ data: replacement });
        return true;
      });
    },

    revokeFamily(familyId: string) {
      return prisma.refreshSession.updateMany({
        where: { familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },

    revokeToken(tokenHash: string, type: string) {
      return prisma.refreshSession.updateMany({
        where: { tokenHash, type, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    },
  };
}
