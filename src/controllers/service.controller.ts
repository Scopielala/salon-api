// Purpose: Handles salon service HTTP requests. Connects service routes to service business logic.
import type { ParamsDictionary } from 'express-serve-static-core';
import type { createServiceService, ServiceInput } from '../services/service.service.js';
import { catchAsync } from '../utils/catchAsync.js';

type ServiceService = ReturnType<typeof createServiceService>;

export function createServiceController(serviceService: ServiceService) {
  return {
    getAll: catchAsync(async (_req, res) => {
      res.json(await serviceService.getAllServices());
    }),

    getById: catchAsync<{ id: string }>(async (req, res) => {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid service id' });
      res.json(await serviceService.getServiceById(id));
    }),

    create: catchAsync<ParamsDictionary, unknown, ServiceInput>(async (req, res) => {
      const service = await serviceService.createService(req.body);
      res.status(201).json(service);
    }),

    update: catchAsync<{ id: string }, unknown, ServiceInput>(async (req, res) => {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid service id' });
      res.json(await serviceService.updateService(id, req.body));
    }),

    remove: catchAsync<{ id: string }>(async (req, res) => {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid service id' });
      await serviceService.deleteService(id);
      res.status(204).send();
    }),
  };
}
