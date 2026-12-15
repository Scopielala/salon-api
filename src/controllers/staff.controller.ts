// Purpose: Handles staff account administration requests. Connects admin staff routes to staff services.
import type { ParamsDictionary } from 'express-serve-static-core';
import type { CreateStaffInput, createStaffService } from '../services/staff.service.js';
import { catchAsync } from '../utils/catchAsync.js';

type StaffService = ReturnType<typeof createStaffService>;

export function createStaffController(staffService: StaffService) {
  return {
    create: catchAsync<ParamsDictionary, unknown, CreateStaffInput>(async (req, res) => {
      const staff = await staffService.createStaff(req.body);
      res.status(201).json(staff);
    }),

    getAll: catchAsync(async (_req, res) => {
      res.json(await staffService.listStaff());
    }),
  };
}
