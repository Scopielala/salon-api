// Purpose: Creates and lists staff accounts with hashed passwords. Connects staff administration to the staff repository.
import bcrypt from 'bcrypt';
import type { createStaffRepository } from '../repositories/staff.repository.js';
import { AppError } from '../utils/appError.js';
import { hasPrismaErrorCode } from '../utils/prismaError.js';

type StaffRepository = ReturnType<typeof createStaffRepository>;
const SALT_ROUNDS = 10;

export interface CreateStaffInput {
  name?: string | null;
  email?: string | null;
  password?: string;
  role?: string;
}

export function createStaffService(staffRepository: StaffRepository) {
  return {
    async createStaff(data: CreateStaffInput) {
      const name = data.name?.trim();
      const email = data.email?.trim().toLowerCase();
      const password = data.password;
      const role = data.role === 'admin' ? 'admin' : 'staff';

      if (!name || !email || !password) {
        throw new AppError('name, email, and password are required', 400);
      }
      if (password.length < 8) {
        throw new AppError('Password must be at least 8 characters', 400);
      }

      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

      try {
        const staff = await staffRepository.create({ name, email, passwordHash, role });
        return sanitize(staff);
      } catch (error: unknown) {
        if (hasPrismaErrorCode(error, 'P2002')) {
          throw new AppError(`A staff account with email "${email}" already exists`, 409);
        }
        throw error;
      }
    },

    async listStaff() {
      const staffList = await staffRepository.findAll();
      return staffList.map(sanitize);
    },
  };
}

function sanitize<T extends { passwordHash: string }>(staff: T): Omit<T, 'passwordHash'> {
  const { passwordHash: _passwordHash, ...safe } = staff;
  return safe;
}
