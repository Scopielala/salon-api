// Purpose: Runs rendered-service record queries with related barber and service data. Connects record services to PostgreSQL.
import type { Prisma, PrismaClient } from '../generated/prisma/index.js';

const recordRelations = { barber: true, service: true } satisfies Prisma.ServiceRecordInclude;

export function createServiceRecordRepository(prisma: PrismaClient) {
  return {
    findAll: () =>
      prisma.serviceRecord.findMany({
        include: recordRelations,
        orderBy: { createdAt: 'desc' },
      }),

    findById: (id: number) =>
      prisma.serviceRecord.findUnique({ where: { id }, include: recordRelations }),

    create: (data: Prisma.ServiceRecordUncheckedCreateInput) =>
      prisma.serviceRecord.create({ data, include: recordRelations }),

    update: (id: number, data: Prisma.ServiceRecordUncheckedUpdateInput) =>
      prisma.serviceRecord.update({ where: { id }, data, include: recordRelations }),

    remove: (id: number) => prisma.serviceRecord.delete({ where: { id } }),
  };
}
