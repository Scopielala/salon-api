// Purpose: Forwards rejected async handlers to Express error middleware while retaining route types. Connects controllers to centralized error handling.
import type { RequestHandler } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import type { ParsedQs } from 'qs';

export function catchAsync<
  Params = ParamsDictionary,
  ResBody = unknown,
  ReqBody = unknown,
  ReqQuery = ParsedQs,
  Locals extends Record<string, unknown> = Record<string, unknown>,
>(
  handler: RequestHandler<Params, ResBody, ReqBody, ReqQuery, Locals>
): RequestHandler<Params, ResBody, ReqBody, ReqQuery, Locals> {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
