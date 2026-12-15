// Purpose: Declares staff appointment endpoints. Connects appointment URLs to appointment controllers.
import { Router } from 'express';
import type { createAppointmentController } from '../controllers/appointment.controller.js';

type AppointmentController = ReturnType<typeof createAppointmentController>;

export function createAppointmentRouter(appointmentController: AppointmentController) {
  const router = Router();
  router.get('/', appointmentController.listAll);
  router.put('/:id', appointmentController.updateStatus);
  router.get('/:id/completion-draft', appointmentController.completionDraft);
  router.post('/:id/complete', appointmentController.complete);
  return router;
}
