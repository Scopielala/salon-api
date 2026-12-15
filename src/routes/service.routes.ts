// Purpose: Declares salon service endpoints. Connects service URLs to service controllers.
import { Router } from 'express';
import type { createServiceController } from '../controllers/service.controller.js';

type ServiceController = ReturnType<typeof createServiceController>;

export function createServiceRouter(serviceController: ServiceController) {
  const router = Router();
  router.get('/', serviceController.getAll);
  router.get('/:id', serviceController.getById);
  router.post('/', serviceController.create);
  router.put('/:id', serviceController.update);
  router.delete('/:id', serviceController.remove);
  return router;
}
