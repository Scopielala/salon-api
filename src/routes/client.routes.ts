// Purpose: Declares client session and profile endpoints. Connects client URLs to controllers and client authentication.
import { Router } from 'express';
import type { createClientController } from '../controllers/client.controller.js';
import { requireClientAuth } from '../middleware/auth.middleware.js';

type ClientController = ReturnType<typeof createClientController>;

export function createClientRouter(clientController: ClientController) {
  const router = Router();
  router.post('/login', clientController.clientLogIn);
  router.post('/refresh', clientController.clientRefresh);
  router.post('/logout', clientController.clientLogout);
  router.get('/profile', requireClientAuth, clientController.getProfile);
  return router;
}
