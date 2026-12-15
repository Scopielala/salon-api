// Purpose: Validates bookings, status changes, and appointment completion. Connects appointment controllers to repositories while preserving booking snapshots and completion rules.
import prismaPkg from '../generated/prisma/index.js';
import type { AppointmentStatus } from '../generated/prisma/index.js';
import type { createAppointmentRepository } from '../repositories/appointment.repository.js';
import type { createBarberRepository } from '../repositories/barber.repository.js';
import type { createServiceRepository } from '../repositories/service.repository.js';
import { AppError } from '../utils/appError.js';

const { Prisma } = prismaPkg;

type AppointmentRepository = ReturnType<typeof createAppointmentRepository>;
type BarberRepository = ReturnType<typeof createBarberRepository>;
type ServiceRepository = ReturnType<typeof createServiceRepository>;
type AppointmentDetails = NonNullable<Awaited<ReturnType<AppointmentRepository['findById']>>>;

const STAFF_SETTABLE_STATUSES: AppointmentStatus[] = [
  'confirmed',
  'in_progress',
  'cancelled',
  'no_show',
] satisfies AppointmentStatus[];
const COMPLETABLE_STATUSES: AppointmentStatus[] = ['confirmed', 'in_progress'];
const MAX_NOTES_LENGTH = 500;

export interface CreateAppointmentInput {
  barberId?: unknown;
  serviceIds?: unknown;
  scheduledAt?: string | number | Date;
  notes?: unknown;
}

export interface UpdateAppointmentStatusInput {
  status?: string;
  cancellationReason?: string | null;
}

export interface CompleteAppointmentInput {
  adjustments?: unknown;
}

function assertCompletable(appointment: AppointmentDetails): void {
  if (!COMPLETABLE_STATUSES.includes(appointment.status)) {
    throw new AppError(
      `Only ${COMPLETABLE_STATUSES.join(' or ')} appointments can be completed (this one is ${appointment.status})`,
      409
    );
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function buildRecords(appointment: AppointmentDetails, adjustments: unknown) {
  const overrides = new Map<number, number>();

  if (adjustments !== undefined) {
    if (!Array.isArray(adjustments)) {
      throw new AppError('adjustments must be an array', 400);
    }
    for (const adjustment of adjustments as unknown[]) {
      const data = isRecord(adjustment) ? adjustment : {};
      const serviceId = Number(data.serviceId);
      const amountPaid = Number(data.amountPaid);
      if (!Number.isInteger(serviceId)) {
        throw new AppError('Each adjustment needs an integer serviceId', 400);
      }
      if (!Number.isFinite(amountPaid) || amountPaid <= 0) {
        throw new AppError('Each adjustment needs a positive amountPaid', 400);
      }
      if (overrides.has(serviceId)) {
        throw new AppError(`Duplicate adjustment for service ${serviceId}`, 400);
      }
      overrides.set(serviceId, amountPaid);
    }
  }

  const bookedIds = new Set(appointment.services.map((item) => item.serviceId));
  for (const serviceId of overrides.keys()) {
    if (!bookedIds.has(serviceId)) {
      throw new AppError(`Service ${serviceId} is not part of this appointment`, 400);
    }
  }

  return appointment.services.map((item) => ({
    barberId: appointment.barberId,
    serviceId: item.serviceId,
    amountPaid: overrides.get(item.serviceId) ?? item.priceAtBooking,
  }));
}

export function createAppointmentService(
  appointmentRepository: AppointmentRepository,
  barberRepository: BarberRepository,
  serviceRepository: ServiceRepository
) {
  return {
    async createAppointment(clientId: number, data: CreateAppointmentInput) {
      const barberId = Number(data.barberId);
      if (!Number.isInteger(barberId)) {
        throw new AppError('barberId is required and must be an integer', 400);
      }

      const serviceIds = Array.isArray(data.serviceIds)
        ? data.serviceIds.map((serviceId: unknown) => Number(serviceId))
        : [];
      if (serviceIds.length === 0 || serviceIds.some((id) => !Number.isInteger(id))) {
        throw new AppError('serviceIds must be a non-empty array of integers', 400);
      }

      const scheduledAt = new Date(
        data.scheduledAt instanceof Date
          ? data.scheduledAt.getTime()
          : data.scheduledAt ?? ''
      );
      if (Number.isNaN(scheduledAt.getTime())) {
        throw new AppError('scheduledAt must be a valid date', 400);
      }
      if (scheduledAt <= new Date()) {
        throw new AppError('scheduledAt must be in the future', 400);
      }

      let notes: string | null = null;
      if (data.notes !== undefined && data.notes !== null) {
        if (typeof data.notes !== 'string') {
          throw new AppError('notes must be a string', 400);
        }
        notes = data.notes.trim() || null;
        if (notes && notes.length > MAX_NOTES_LENGTH) {
          throw new AppError(`notes cannot exceed ${MAX_NOTES_LENGTH} characters`, 400);
        }
      }

      const barber = await barberRepository.findById(barberId);
      if (!barber) {
        throw new AppError(`Barber with id ${barberId} not found`, 404);
      }
      if (!barber.isActive) {
        throw new AppError(`Barber with id ${barberId} is not currently active`, 400);
      }

      const services = await serviceRepository.findManyByIds(serviceIds);
      const foundIds = new Set(services.map((service) => service.id));
      const missingIds = serviceIds.filter((id) => !foundIds.has(id));
      if (missingIds.length > 0) {
        throw new AppError(`Service(s) not found: ${missingIds.join(', ')}`, 404);
      }

      const items = services.map((service) => ({
        serviceId: service.id,
        priceAtBooking: service.defaultPrice,
      }));
      const totalPrice = services.reduce(
        (sum, service) => sum.plus(service.defaultPrice),
        new Prisma.Decimal(0)
      );
      const durationMinutes = services.reduce(
        (sum, service) => sum + service.defaultDurationMinutes,
        0
      );

      return appointmentRepository.create({
        clientId,
        barberId,
        scheduledAt,
        durationMinutes,
        totalPrice,
        notes,
        items,
      });
    },

    async getMyAppointments(clientId: number) {
      return appointmentRepository.findByClientId(clientId);
    },

    async getAllAppointments() {
      return appointmentRepository.findAll();
    },

    async updateStatus(id: number, data: UpdateAppointmentStatusInput) {
      if (!data.status || !STAFF_SETTABLE_STATUSES.includes(data.status as AppointmentStatus)) {
        throw new AppError(
          `status must be one of: ${STAFF_SETTABLE_STATUSES.join(', ')}`,
          400
        );
      }

      const appointment = await appointmentRepository.findById(id);
      if (!appointment) {
        throw new AppError(`Appointment with id ${id} not found`, 404);
      }
      if (appointment.status === 'completed') {
        throw new AppError('Cannot change the status of a completed appointment', 409);
      }

      const statusData: {
        status: AppointmentStatus;
        cancelledAt?: Date;
        cancellationReason?: string | null;
      } = { status: data.status as AppointmentStatus };
      if (data.status === 'cancelled') {
        statusData.cancelledAt = new Date();
        statusData.cancellationReason = data.cancellationReason?.trim() || null;
      }

      return appointmentRepository.updateStatus(id, statusData);
    },

    async getCompletionDraft(id: number) {
      const appointment = await appointmentRepository.findById(id);
      if (!appointment) {
        throw new AppError(`Appointment with id ${id} not found`, 404);
      }
      assertCompletable(appointment);

      return {
        appointmentId: appointment.id,
        barberId: appointment.barberId,
        records: appointment.services.map((item) => ({
          serviceId: item.serviceId,
          serviceName: item.service.name,
          amountPaid: item.priceAtBooking,
        })),
        totalPrice: appointment.totalPrice,
      };
    },

    async completeAppointment(id: number, data: CompleteAppointmentInput) {
      const appointment = await appointmentRepository.findById(id);
      if (!appointment) {
        throw new AppError(`Appointment with id ${id} not found`, 404);
      }
      assertCompletable(appointment);

      const records = buildRecords(appointment, data?.adjustments);
      const completed = await appointmentRepository.completeWithRecords(
        id,
        COMPLETABLE_STATUSES,
        records
      );
      if (!completed) {
        throw new AppError(
          'This appointment was just updated by someone else. Please reload and try again.',
          409
        );
      }
      return completed;
    },
  };
}
