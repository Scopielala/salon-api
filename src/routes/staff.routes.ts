// Purpose: Declares staff account administration endpoints. Mounted behind staff authentication and admin authorization.
import { Router } from 'express';
import type { createStaffController } from '../controllers/staff.controller.js';

type StaffController = ReturnType<typeof createStaffController>;

export function createStaffRouter(staffController: StaffController) {
  const router = Router();
  router.post('/', staffController.create);
  router.get('/', staffController.getAll);
  return router;
}
