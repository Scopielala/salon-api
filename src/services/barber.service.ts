// Purpose: Applies barber validation and database-error mapping. Connects barber controllers to the barber repository.
import type { createBarberRepository } from '../repositories/barber.repository.js';
import { AppError } from '../utils/appError.js';
import { hasPrismaErrorCode } from '../utils/prismaError.js';

type BarberRepository = ReturnType<typeof createBarberRepository>;

export interface BarberInput {
  name?: string | null;
  isActive?: unknown;
}

export function createBarberService(barberRepository: BarberRepository) {
  return {
    async getAllBarbers() {
      return barberRepository.findAll();
    },

    async getBarberById(id: number) {
      const barber = await barberRepository.findById(id);
      if (!barber) {
        throw new AppError(`Barber with id ${id} not found`, 404);
      }
      return barber;
    },

    async createBarber(data: BarberInput) {
      const name = data.name?.trim();
      if (!name) {
        throw new AppError('Barber name is required', 400);
      }

      try {
        return await barberRepository.create({ name });
      } catch (error: unknown) {
        if (hasPrismaErrorCode(error, 'P2002')) {
          throw new AppError(`A barber named "${name}" already exists`, 409);
        }
        throw error;
      }
    },

    async updateBarber(id: number, data: BarberInput) {
      const updateData: { name?: string; isActive?: boolean } = {};

      if (data.name !== undefined) {
        const name = data.name!.trim();
        if (!name) {
          throw new AppError('Barber name cannot be empty', 400);
        }
        updateData.name = name;
      }

      if (data.isActive !== undefined) {
        updateData.isActive = Boolean(data.isActive);
      }

      try {
        return await barberRepository.update(id, updateData);
      } catch (error: unknown) {
        if (hasPrismaErrorCode(error, 'P2025')) {
          throw new AppError(`Barber with id ${id} not found`, 404);
        }
        if (hasPrismaErrorCode(error, 'P2002')) {
          throw new AppError(`A barber named "${updateData.name}" already exists`, 409);
        }
        throw error;
      }
    },

    async deleteBarber(id: number) {
      try {
        await barberRepository.remove(id);
      } catch (error: unknown) {
        if (hasPrismaErrorCode(error, 'P2025')) {
          throw new AppError(`Barber with id ${id} not found`, 404);
        }
        if (hasPrismaErrorCode(error, 'P2003')) {
          throw new AppError('Cannot delete a barber who has existing service records', 409);
        }
        throw error;
      }
    },
  };
}
