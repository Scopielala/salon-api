// Purpose: Runs appointment and completion queries through Prisma. Connects appointment services to PostgreSQL, including atomic completion writes.
import type {
  AppointmentStatus,
  Prisma,
  PrismaClient,
} from '../generated/prisma/index.js';

const appointmentRelations = {
  client: true,
  barber: true,
  services: { include: { service: true } },
  serviceRecords: true,
} satisfies Prisma.AppointmentInclude;

interface CreateAppointmentData {
  clientId: number;
  barberId: number;
  scheduledAt: Date;
  durationMinutes: number;
  totalPrice: Prisma.Decimal;
  notes: string | null;
  items: Prisma.AppointmentServiceUncheckedCreateWithoutAppointmentInput[];
}

export function createAppointmentRepository(prisma: PrismaClient) {
  return {
    findAll: () =>
      prisma.appointment.findMany({
        include: appointmentRelations,
        orderBy: { scheduledAt: 'asc' },
      }),
    findById: (id: number) =>
      prisma.appointment.findUnique({ where: { id }, include: appointmentRelations }),
    findByClientId: (clientId: number) =>
      prisma.appointment.findMany({
        where: { clientId },
        include: appointmentRelations,
        orderBy: { scheduledAt: 'asc' },
      }),
    create: ({ clientId, barberId, scheduledAt, durationMinutes, totalPrice, notes, items }: CreateAppointmentData) =>
      prisma.appointment.create({
        data: {
          clientId,
          barberId,
          scheduledAt,
          durationMinutes,
          totalPrice,
          notes,
          services: { create: items },
        },
        include: appointmentRelations,
      }),

    updateStatus: (id: number, statusData: Prisma.AppointmentUpdateInput) =>
      prisma.appointment.update({ where: { id }, data: statusData, include: appointmentRelations }),

    completeWithRecords: (
      id: number,
      allowedStatuses: AppointmentStatus[],
      records: Prisma.ServiceRecordCreateManyInput[],
    ) => prisma.$transaction(async (tx) => {
      const { count } = await tx.appointment.updateMany({
        where: { id, status: { in: allowedStatuses } },
        data: { status: 'completed', completedAt: new Date() },
      });
      if (count === 0) return null;

      await tx.serviceRecord.createMany({
        data: records.map((record) => ({ ...record, appointmentId: id })),
      });

      return tx.appointment.findUnique({ where: { id }, include: appointmentRelations });
    }),
  };
}
