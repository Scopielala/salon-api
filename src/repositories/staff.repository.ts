// Purpose: Runs staff account queries through Prisma. Connects authentication and staff services to PostgreSQL.
import type { Prisma, PrismaClient } from '../generated/prisma/index.js';

export function createStaffRepository(prisma: PrismaClient) {
  return {
    findByEmail: (email: string) => prisma.staff.findUnique({ where: { email } }),
    findById: (id: number) => prisma.staff.findUnique({ where: { id } }),
    findAll: () => prisma.staff.findMany({ orderBy: { name: 'asc' } }),
    create: (data: Prisma.StaffCreateInput) => prisma.staff.create({ data }),
  };
}
