import { NextFunction, Request, RequestHandler, Response } from 'express';

/** Lets route handlers be async and forwards rejected promises to Express error handling. */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
