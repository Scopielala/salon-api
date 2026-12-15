// Purpose: Handles staff login, refresh, and logout requests. Connects auth routes to authentication services.
import type { ParamsDictionary } from 'express-serve-static-core';
import type { createAuthService } from '../services/auth.service.js';
import { catchAsync } from '../utils/catchAsync.js';

type AuthService = ReturnType<typeof createAuthService>;
interface StaffLoginBody {
  email?: unknown;
  password?: unknown;
}
interface RefreshBody {
  refreshToken?: unknown;
}

export function createAuthController(authService: AuthService) {
  return {
    staffLogin: catchAsync<ParamsDictionary, unknown, StaffLoginBody>(async (req, res) => {
      const { email, password } = req.body;
      const result = await authService.staffLogin(email, password);
      res.json(result);
    }),

    staffRefresh: catchAsync<ParamsDictionary, unknown, RefreshBody>(async (req, res) => {
      const result = await authService.refreshStaff(req.body.refreshToken);
      res.json(result);
    }),

    staffLogout: catchAsync<ParamsDictionary, unknown, RefreshBody>(async (req, res) => {
      await authService.logoutStaff(req.body.refreshToken);
      res.status(204).end();
    }),
  };
}
