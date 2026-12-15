// Purpose: Runs client lookup and phone-based upsert queries. Connects client services to PostgreSQL.
import type { PrismaClient } from '../generated/prisma/index.js';

export function createClientRepository(prisma: PrismaClient) {
  return {
    findByPhone: (phone: string) => prisma.client.findUnique({ where: { phone } }),
    findById: (id: number) => prisma.client.findUnique({ where: { id } }),
    upsertByPhone: (phone: string, name: string) =>
      prisma.client.upsert({
        where: { phone },
        update: {}, // Existing client details are intentionally left unchanged.
        create: { phone, name },
      }),
  };
}
