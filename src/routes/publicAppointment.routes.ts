// Purpose: Declares client booking and appointment-list endpoints. Connects public appointment URLs to appointment controllers.
import { Router } from 'express';
import type { createAppointmentController } from '../controllers/appointment.controller.js';

type AppointmentController = ReturnType<typeof createAppointmentController>;

export function createPublicAppointmentRouter(appointmentController: AppointmentController) {
  const router = Router();
  router.post('/', appointmentController.create);
  router.get('/', appointmentController.listMine);
  return router;
}
