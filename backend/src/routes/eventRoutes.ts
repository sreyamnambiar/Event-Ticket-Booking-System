import { RequestHandler, Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import { EventService } from '../services/eventService';
import { addSeatsSchema, createEventSchema, parse, parseId, searchSchema, updateEventSchema } from '../validation/schemas';
import { asyncHandler } from './asyncHandler';

export function eventRoutes(eventService: EventService, requireLogin: RequestHandler): Router {
  const router = Router();
  router.use(requireLogin);

  router.get('/', (_req, res) => {
    res.json(eventService.listUpcoming());
  });

  // Must be registered before "/:id" routes so "search" is not read as an id.
  router.get('/search', (req, res) => {
    res.json(eventService.search(parse(searchSchema, req.query)));
  });

  router.post('/', requireAdmin, (req, res) => {
    res.status(201).json(eventService.create(parse(createEventSchema, req.body)));
  });

  router.put('/:id', requireAdmin, (req, res) => {
    res.json(eventService.update(parseId(req.params.id), parse(updateEventSchema, req.body)));
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    eventService.delete(parseId(req.params.id));
    res.status(204).end();
  });

  router.post('/:id/add-seats', requireAdmin, (req, res) => {
    const { seats } = parse(addSeatsSchema, req.body);
    res.json(eventService.addSeats(parseId(req.params.id), seats));
  });

  return router;
}
