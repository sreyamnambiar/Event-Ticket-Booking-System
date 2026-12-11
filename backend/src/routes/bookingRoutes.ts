import { RequestHandler, Router } from 'express';
import { BookingService } from '../services/bookingService';
import { parseId } from '../validation/schemas';

export function bookingRoutes(bookingService: BookingService, requireLogin: RequestHandler): Router {
  const router = Router();
  router.use(requireLogin);

  router.get('/me', (req, res) => {
    res.json(bookingService.listForUser(req.auth!.userId));
  });

  router.post('/:id/cancel', (req, res) => {
    res.json(bookingService.cancel(req.auth!.userId, parseId(req.params.id)));
  });

  return router;
}
