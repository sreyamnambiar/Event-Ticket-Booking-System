import { RequestHandler, Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import { BookingService } from '../services/bookingService';
import { EventService } from '../services/eventService';
import { addSeatsSchema, bookTicketsSchema, createEventSchema, parse, parseId, searchSchema, updateEventSchema } from '../validation/schemas';
import { asyncHandler } from './asyncHandler';

export function eventRoutes(
  eventService: EventService,
  bookingService: BookingService,
  requireLogin: RequestHandler,
): Router {
  const router = Router();
  router.use(requireLogin);

  router.get(
    '/',
    asyncHandler(async (_req, res) => {
      res.json(await eventService.listUpcoming());
    }),
  );

  // Must be registered before "/:id" routes so "search" is not read as an id.
  router.get(
    '/search',
    asyncHandler(async (req, res) => {
      res.json(await eventService.search(parse(searchSchema, req.query)));
    }),
  );

  router.post(
    '/',
    requireAdmin,
    asyncHandler(async (req, res) => {
      res.status(201).json(await eventService.create(parse(createEventSchema, req.body)));
    }),
  );

  router.put(
    '/:id',
    requireAdmin,
    asyncHandler(async (req, res) => {
      res.json(await eventService.update(parseId(req.params.id), parse(updateEventSchema, req.body)));
    }),
  );

  router.delete(
    '/:id',
    requireAdmin,
    asyncHandler(async (req, res) => {
      await eventService.delete(parseId(req.params.id));
      res.status(204).end();
    }),
  );

  router.post(
    '/:id/add-seats',
    requireAdmin,
    asyncHandler(async (req, res) => {
      const { seats } = parse(addSeatsSchema, req.body);
      res.json(await eventService.addSeats(parseId(req.params.id), seats));
    }),
  );

  router.post(
    '/:id/book',
    asyncHandler(async (req, res) => {
      const { tickets } = parse(bookTicketsSchema, req.body);
      res.status(201).json(await bookingService.book(req.auth!.userId, parseId(req.params.id), tickets));
    }),
  );

  return router;
}
