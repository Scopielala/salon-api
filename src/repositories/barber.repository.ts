// Purpose: Runs barber queries through Prisma. Connects barber services to PostgreSQL.
import type { Prisma, PrismaClient } from '../generated/prisma/index.js';

export function createBarberRepository(prisma: PrismaClient) {
  return {
    findAll: () => prisma.barber.findMany({ orderBy: { name: 'asc' } }),
    findById: (id: number) => prisma.barber.findUnique({ where: { id } }),
    create: (data: Prisma.BarberCreateInput) => prisma.barber.create({ data }),
    update: (id: number, data: Prisma.BarberUpdateInput) =>
      prisma.barber.update({ where: { id }, data }),
    remove: (id: number) => prisma.barber.delete({ where: { id } }),
  };
}
