// Purpose: Runs salon service queries through Prisma. Connects service business logic to PostgreSQL.
import type { Prisma, PrismaClient } from '../generated/prisma/index.js';

export function createServiceRepository(prisma: PrismaClient) {
  return {
    findAll: () => prisma.service.findMany({ orderBy: { name: 'asc' } }),
    findById: (id: number) => prisma.service.findUnique({ where: { id } }),
    findManyByIds: (ids: number[]) =>
      prisma.service.findMany({ where: { id: { in: ids } } }),
    create: (data: Prisma.ServiceCreateInput) => prisma.service.create({ data }),
    update: (id: number, data: Prisma.ServiceUpdateInput) =>
      prisma.service.update({ where: { id }, data }),
    remove: (id: number) => prisma.service.delete({ where: { id } }),
  };
}
