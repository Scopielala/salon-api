// Purpose: Declares rendered-service record endpoints. Connects record URLs to service-record controllers.
import { Router } from 'express';
import type { createServiceRecordController } from '../controllers/serviceRecord.controller.js';

type ServiceRecordController = ReturnType<typeof createServiceRecordController>;

export function createServiceRecordRouter(serviceRecordController: ServiceRecordController) {
  const router = Router();
  router.get('/', serviceRecordController.getAll);
  router.get('/:id', serviceRecordController.getById);
  router.post('/', serviceRecordController.create);
  router.put('/:id', serviceRecordController.update);
  router.delete('/:id', serviceRecordController.remove);
  return router;
}
