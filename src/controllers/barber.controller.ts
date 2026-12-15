// Purpose: Handles barber resource HTTP requests. Connects barber routes to barber business logic.
import type { ParamsDictionary } from 'express-serve-static-core';
import type { createBarberService } from '../services/barber.service.js';
import type { BarberInput } from '../services/barber.service.js';
import { catchAsync } from '../utils/catchAsync.js';

type BarberService = ReturnType<typeof createBarberService>;

export function createBarberController(barberService: BarberService) {
  return {
    getAll: catchAsync(async (_req, res) => {
      res.json(await barberService.getAllBarbers());
    }),

    getById: catchAsync<{ id: string }>(async (req, res) => {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid barber id' });
      res.json(await barberService.getBarberById(id));
    }),

    create: catchAsync<ParamsDictionary, unknown, BarberInput>(async (req, res) => {
      const barber = await barberService.createBarber(req.body);
      res.status(201).json(barber);
    }),

    update: catchAsync<{ id: string }, unknown, BarberInput>(async (req, res) => {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid barber id' });
      res.json(await barberService.updateBarber(id, req.body));
    }),

    remove: catchAsync<{ id: string }>(async (req, res) => {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid barber id' });
      await barberService.deleteBarber(id);
      res.status(204).send();
    }),
  };
}
