import { RequestHandler, Router } from 'express';
import { BookingService } from '../services/bookingService';
import { parseId } from '../validation/schemas';
import { asyncHandler } from './asyncHandler';

export function bookingRoutes(bookingService: BookingService, requireLogin: RequestHandler): Router {
  const router = Router();
  router.use(requireLogin);

  router.get(
    '/me',
    asyncHandler(async (req, res) => {
      res.json(await bookingService.listForUser(req.auth!.userId));
    }),
  );

  router.post(
    '/:id/cancel',
    asyncHandler(async (req, res) => {
      res.json(await bookingService.cancel(req.auth!.userId, parseId(req.params.id)));
    }),
  );

  return router;
}
