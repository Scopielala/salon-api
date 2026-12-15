// Purpose: Assembles API v1 resource routers and authentication boundaries. Connects the Express app to route modules and controllers.
import { Router } from 'express';
import type { createAppointmentController } from '../../controllers/appointment.controller.js';
import type { createAuthController } from '../../controllers/auth.controller.js';
import type { createBarberController } from '../../controllers/barber.controller.js';
import type { createClientController } from '../../controllers/client.controller.js';
import type { createServiceController } from '../../controllers/service.controller.js';
import type { createServiceRecordController } from '../../controllers/serviceRecord.controller.js';
import type { createStaffController } from '../../controllers/staff.controller.js';
import { requireClientAuth, requireRole, requireStaffAuth } from '../../middleware/auth.middleware.js';
import { createAppointmentRouter } from '../appointment.routes.js';
import { createAuthRouter } from '../auth.routes.js';
import { createBarberRouter } from '../barber.routes.js';
import { createClientRouter } from '../client.routes.js';
import { createPublicAppointmentRouter } from '../publicAppointment.routes.js';
import { createServiceRouter } from '../service.routes.js';
import { createServiceRecordRouter } from '../serviceRecord.routes.js';
import { createStaffRouter } from '../staff.routes.js';

interface V1Controllers {
  barberController: ReturnType<typeof createBarberController>;
  serviceController: ReturnType<typeof createServiceController>;
  serviceRecordController: ReturnType<typeof createServiceRecordController>;
  authController: ReturnType<typeof createAuthController>;
  staffController: ReturnType<typeof createStaffController>;
  clientController: ReturnType<typeof createClientController>;
  appointmentController: ReturnType<typeof createAppointmentController>;
}

export function createV1Router({
  barberController,
  serviceController,
  serviceRecordController,
  authController,
  staffController,
  clientController,
  appointmentController,
}: V1Controllers) {
  const router = Router();

  router.use('/auth', createAuthRouter(authController));
  router.use('/barbers', requireStaffAuth, createBarberRouter(barberController));
  router.use('/services', requireStaffAuth, createServiceRouter(serviceController));
  router.use('/service-records', requireStaffAuth, createServiceRecordRouter(serviceRecordController));
  router.use('/staff', requireStaffAuth, requireRole('admin'), createStaffRouter(staffController));
  router.use('/public/clients', createClientRouter(clientController));
  router.use('/appointments', requireStaffAuth, createAppointmentRouter(appointmentController));
  router.use('/public/appointments', requireClientAuth, createPublicAppointmentRouter(appointmentController));

  return router;
}
