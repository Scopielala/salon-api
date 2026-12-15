// Purpose: Handles appointment HTTP requests and responses. Connects appointment routes to appointment business logic.
import type {
  CompleteAppointmentInput,
  CreateAppointmentInput,
  createAppointmentService,
  UpdateAppointmentStatusInput,
} from '../services/appointment.service.js';
import { catchAsync } from '../utils/catchAsync.js';

type AppointmentService = ReturnType<typeof createAppointmentService>;

export function createAppointmentController(appointmentService: AppointmentService) {
  return {
    create: catchAsync<Record<string, string | string[]>, unknown, CreateAppointmentInput>(async (req, res) => {
      const appointment = await appointmentService.createAppointment(req.client!.id, req.body);
      res.status(201).json(appointment);
    }),

    listMine: catchAsync(async (req, res) => {
      res.json(await appointmentService.getMyAppointments(req.client!.id));
    }),

    listAll: catchAsync(async (_req, res) => {
      res.json(await appointmentService.getAllAppointments());
    }),

    updateStatus: catchAsync<{ id: string }, unknown, UpdateAppointmentStatusInput>(async (req, res) => {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid appointment id' });
      const appointment = await appointmentService.updateStatus(id, req.body);
      res.json(appointment);
    }),

    completionDraft: catchAsync<{ id: string }>(async (req, res) => {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid appointment id' });
      res.json(await appointmentService.getCompletionDraft(id));
    }),

    complete: catchAsync<{ id: string }, unknown, CompleteAppointmentInput>(async (req, res) => {
      const id = Number(req.params.id);
      if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid appointment id' });
      res.json(await appointmentService.completeAppointment(id, req.body));
    }),
  };
}
