import cors from 'cors';
import Database from 'better-sqlite3';
import express, { Express } from 'express';
import { Clock } from './clock';
import { authenticate } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { EventRepository } from './repositories/eventRepository';
import { UserRepository } from './repositories/userRepository';
import { authRoutes } from './routes/authRoutes';
import { eventRoutes } from './routes/eventRoutes';
import { bookingRoutes } from './routes/bookingRoutes';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';

export interface AppDependencies {
  db: Database.Database;
  clock: Clock;
  jwtSecret: string;
  jwtExpiresIn: string;
}

/** Wires repositories, services and routes together. No global state, so tests can build many apps. */
export function createApp(deps: AppDependencies): Express {
  const userRepository = new UserRepository(deps.db);
  const authService = new AuthService(userRepository, deps.clock, {
    jwtSecret: deps.jwtSecret,
    jwtExpiresIn: deps.jwtExpiresIn,
  });
  const eventService = new EventService(new EventRepository(deps.db), deps.clock);
  const requireLogin = authenticate(authService);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(authService));
  app.use('/api/events', eventRoutes(eventService, requireLogin));
  app.use('/api/bookings', bookingRoutes(requireLogin));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
