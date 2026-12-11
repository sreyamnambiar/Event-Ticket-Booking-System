import { Router } from 'express';

// Placeholder so the auth-protection tests have a protected route to hit.
// Real behaviour arrives with the booking tests.
export function bookingRoutes(authenticateMiddleware: import('express').RequestHandler): Router {
  const router = Router();
  router.get('/me', authenticateMiddleware, (_req, res) => {
    res.json([]);
  });
  return router;
}
