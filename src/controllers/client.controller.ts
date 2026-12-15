// Purpose: Handles client login, session, and profile requests. Connects public client routes to client services.
import type { ParamsDictionary } from 'express-serve-static-core';
import type { ClientLoginInput, createClientService } from '../services/client.service.js';
import { catchAsync } from '../utils/catchAsync.js';

type ClientService = ReturnType<typeof createClientService>;
interface RefreshBody {
  refreshToken?: unknown;
}

export function createClientController(clientService: ClientService) {
  return {
    clientLogIn: catchAsync<ParamsDictionary, unknown, ClientLoginInput>(async (req, res) => {
      const result = await clientService.clientLogin(req.body);
      res.status(200).json(result);
    }),

    clientRefresh: catchAsync<ParamsDictionary, unknown, RefreshBody>(async (req, res) => {
      const result = await clientService.refreshClient(req.body.refreshToken);
      res.json(result);
    }),

    clientLogout: catchAsync<ParamsDictionary, unknown, RefreshBody>(async (req, res) => {
      await clientService.logoutClient(req.body.refreshToken);
      res.status(204).end();
    }),

    getProfile: catchAsync(async (req, res) => {
      const client = await clientService.getProfile(req.client!.id);
      res.json(client);
    }),
  };
}
