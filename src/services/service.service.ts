// Purpose: Validates service names, prices, and durations. Connects service controllers to the service repository.
import type { createServiceRepository } from '../repositories/service.repository.js';
import { AppError } from '../utils/appError.js';
import { hasPrismaErrorCode } from '../utils/prismaError.js';

type ServiceRepository = ReturnType<typeof createServiceRepository>;

const MAX_DURATION_MINUTES = 480;

function parsePrice(value: unknown): number {
  const price = Number(value);
  if (!Number.isFinite(price) || price <= 0) {
    throw new AppError('defaultPrice must be a positive number', 400);
  }
  return price;
}

function parseDuration(value: unknown): number {
  const minutes = Number(value);
  if (!Number.isInteger(minutes) || minutes <= 0 || minutes > MAX_DURATION_MINUTES) {
    throw new AppError(
      `defaultDurationMinutes must be a whole number between 1 and ${MAX_DURATION_MINUTES}`,
      400
    );
  }
  return minutes;
}

export interface ServiceInput {
  name?: string | null;
  defaultPrice?: unknown;
  defaultDurationMinutes?: unknown;
}

export function createServiceService(serviceRepository: ServiceRepository) {
  return {
    async getAllServices() {
      return serviceRepository.findAll();
    },

    async getServiceById(id: number) {
      const service = await serviceRepository.findById(id);
      if (!service) {
        throw new AppError(`Service with id ${id} not found`, 404);
      }
      return service;
    },

    async createService(data: ServiceInput) {
      const name = data.name?.trim();
      if (!name) {
        throw new AppError('Service name is required', 400);
      }

      const serviceData: {
        name: string;
        defaultPrice: number;
        defaultDurationMinutes?: number;
      } = { name, defaultPrice: parsePrice(data.defaultPrice) };

      if (data.defaultDurationMinutes !== undefined) {
        serviceData.defaultDurationMinutes = parseDuration(data.defaultDurationMinutes);
      }

      try {
        return await serviceRepository.create(serviceData);
      } catch (error: unknown) {
        if (hasPrismaErrorCode(error, 'P2002')) {
          throw new AppError(`A service named "${name}" already exists`, 409);
        }
        throw error;
      }
    },

    async updateService(id: number, data: ServiceInput) {
      const updateData: {
        name?: string;
        defaultPrice?: number;
        defaultDurationMinutes?: number;
      } = {};

      if (data.name !== undefined) {
        const name = data.name!.trim();
        if (!name) {
          throw new AppError('Service name cannot be empty', 400);
        }
        updateData.name = name;
      }
      if (data.defaultPrice !== undefined) {
        updateData.defaultPrice = parsePrice(data.defaultPrice);
      }
      if (data.defaultDurationMinutes !== undefined) {
        updateData.defaultDurationMinutes = parseDuration(data.defaultDurationMinutes);
      }

      try {
        return await serviceRepository.update(id, updateData);
      } catch (error: unknown) {
        if (hasPrismaErrorCode(error, 'P2025')) {
          throw new AppError(`Service with id ${id} not found`, 404);
        }
        if (hasPrismaErrorCode(error, 'P2002')) {
          throw new AppError(`A service named "${updateData.name}" already exists`, 409);
        }
        throw error;
      }
    },

    async deleteService(id: number) {
      try {
        await serviceRepository.remove(id);
      } catch (error: unknown) {
        if (hasPrismaErrorCode(error, 'P2025')) {
          throw new AppError(`Service with id ${id} not found`, 404);
        }
        if (hasPrismaErrorCode(error, 'P2003')) {
          throw new AppError('Cannot delete a service that has existing service records', 409);
        }
        throw error;
      }
    },
  };
}
