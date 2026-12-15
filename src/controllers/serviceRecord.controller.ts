// Purpose: Handles rendered-service record requests. Connects service-record routes to record business logic.
import type { ParamsDictionary } from 'express-serve-static-core';
import type {
  createServiceRecordService,
  ServiceRecordInput,
} from '../services/serviceRecord.service.js';
import { catchAsync } from '../utils/catchAsync.js';

type ServiceRecordService = ReturnType<typeof createServiceRecordService>;

export function createServiceRecordController(serviceRecordService: ServiceRecordService) {
  return {
    getAll: catchAsync(async (_req, res) => {
      res.json(await serviceRecordService.getAllRecords());
    }),

    getById: catchAsync<{ id: string }>(async (req, res) => {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'Invalid service record id' });
      }
      res.json(await serviceRecordService.getRecordById(id));
    }),

    create: catchAsync<ParamsDictionary, unknown, ServiceRecordInput>(async (req, res) => {
      const record = await serviceRecordService.createRecord(req.body);
      res.status(201).json(record);
    }),

    update: catchAsync<{ id: string }, unknown, ServiceRecordInput>(async (req, res) => {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'Invalid service record id' });
      }
      res.json(await serviceRecordService.updateRecord(id, req.body));
    }),

    remove: catchAsync<{ id: string }>(async (req, res) => {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'Invalid service record id' });
      }
      await serviceRecordService.deleteRecord(id);
      res.status(204).send();
    }),
  };
}
