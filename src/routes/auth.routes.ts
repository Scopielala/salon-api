// Purpose: Declares staff login and session endpoints. Connects authentication URLs to auth controllers.
import { Router } from 'express';
import type { createAuthController } from '../controllers/auth.controller.js';

type AuthController = ReturnType<typeof createAuthController>;

export function createAuthRouter(authController: AuthController) {
  const router = Router();
  router.post('/staff/login', authController.staffLogin);
  router.post('/staff/refresh', authController.staffRefresh);
  router.post('/staff/logout', authController.staffLogout);
  return router;
}
