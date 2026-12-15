// Purpose: Validates and manages records of rendered services. Connects record controllers to barber, service, and record repositories.
import type { createBarberRepository } from '../repositories/barber.repository.js';
import type { createServiceRecordRepository } from '../repositories/serviceRecord.repository.js';
import type { createServiceRepository } from '../repositories/service.repository.js';
import { AppError } from '../utils/appError.js';
import { hasPrismaErrorCode } from '../utils/prismaError.js';

type ServiceRecordRepository = ReturnType<typeof createServiceRecordRepository>;
type BarberRepository = ReturnType<typeof createBarberRepository>;
type ServiceRepository = ReturnType<typeof createServiceRepository>;

export interface ServiceRecordInput {
  barberId?: unknown;
  serviceId?: unknown;
  amountPaid?: unknown;
}

export function createServiceRecordService(
  serviceRecordRepository: ServiceRecordRepository,
  barberRepository: BarberRepository,
  serviceRepository: ServiceRepository
) {
  return {
    async getAllRecords() {
      return serviceRecordRepository.findAll();
    },

    async getRecordById(id: number) {
      const record = await serviceRecordRepository.findById(id);
      if (!record) {
        throw new AppError(`Service record with id ${id} not found`, 404);
      }
      return record;
    },

    async createRecord(data: ServiceRecordInput) {
      const barberId = Number(data.barberId);
      const serviceId = Number(data.serviceId);

      if (!Number.isInteger(barberId) || !Number.isInteger(serviceId)) {
        throw new AppError('barberId and serviceId are required and must be integers', 400);
      }

      const barber = await barberRepository.findById(barberId);
      if (!barber) {
        throw new AppError(`Barber with id ${barberId} not found`, 404);
      }

      const service = await serviceRepository.findById(serviceId);
      if (!service) {
        throw new AppError(`Service with id ${serviceId} not found`, 404);
      }

      let amountPaid: number | typeof service.defaultPrice;
      if (data.amountPaid !== undefined) {
        amountPaid = Number(data.amountPaid);
        if (!Number.isFinite(amountPaid) || amountPaid <= 0) {
          throw new AppError('amountPaid must be a positive number', 400);
        }
      } else {
        amountPaid = service.defaultPrice;
      }

      return serviceRecordRepository.create({ barberId, serviceId, amountPaid });
    },

    async updateRecord(id: number, data: ServiceRecordInput) {
      const updateData: { amountPaid?: number; barberId?: number; serviceId?: number } = {};

      if (data.amountPaid !== undefined) {
        const amountPaid = Number(data.amountPaid);
        if (!Number.isFinite(amountPaid) || amountPaid <= 0) {
          throw new AppError('amountPaid must be a positive number', 400);
        }
        updateData.amountPaid = amountPaid;
      }

      if (data.barberId !== undefined) {
        const barberId = Number(data.barberId);
        const barber = await barberRepository.findById(barberId);
        if (!barber) {
          throw new AppError(`Barber with id ${barberId} not found`, 404);
        }
        updateData.barberId = barberId;
      }

      if (data.serviceId !== undefined) {
        const serviceId = Number(data.serviceId);
        const service = await serviceRepository.findById(serviceId);
        if (!service) {
          throw new AppError(`Service with id ${serviceId} not found`, 404);
        }
        updateData.serviceId = serviceId;
      }

      try {
        return await serviceRecordRepository.update(id, updateData);
      } catch (error: unknown) {
        if (hasPrismaErrorCode(error, 'P2025')) {
          throw new AppError(`Service record with id ${id} not found`, 404);
        }
        throw error;
      }
    },

    async deleteRecord(id: number) {
      try {
        await serviceRecordRepository.remove(id);
      } catch (error: unknown) {
        if (hasPrismaErrorCode(error, 'P2025')) {
          throw new AppError(`Service record with id ${id} not found`, 404);
        }
        throw error;
      }
    },
  };
}
