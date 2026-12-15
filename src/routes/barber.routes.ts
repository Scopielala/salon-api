// Purpose: Declares barber endpoints and admin-only deletion. Connects barber URLs to controllers and role middleware.
import { Router } from 'express';
import type { createBarberController } from '../controllers/barber.controller.js';
import { requireRole } from '../middleware/auth.middleware.js';

type BarberController = ReturnType<typeof createBarberController>;

export function createBarberRouter(barberController: BarberController) {
  const router = Router();
  router.get('/', barberController.getAll);
  router.get('/:id', barberController.getById);
  router.post('/', barberController.create);
  router.put('/:id', barberController.update);
  router.delete('/:id', requireRole('admin'), barberController.remove);
  return router;
}
