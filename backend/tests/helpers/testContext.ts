import request from 'supertest';
import { Express } from 'express';
import { Pool } from 'pg';
import { newDb } from 'pg-mem';
import { createApp } from '../../src/app';
import { initializeDatabase } from '../../src/db/database';
import { seedAdmin } from '../../src/bootstrap/seedAdmin';
import { Clock } from '../../src/clock';

/** A clock the tests can move around, so "past event" rules are easy to hit. */
export class FakeClock implements Clock {
  constructor(private current: Date) {}
  now(): Date {
    return new Date(this.current);
  }
  set(iso: string): void {
    this.current = new Date(iso);
  }
}

export interface TestContext {
  app: Express;
  db: Pool;
  clock: FakeClock;
}

export const ADMIN_EMAIL = 'admin@test.dev';
export const ADMIN_PASSWORD = 'Admin@12345';

/** Fresh PostgreSQL-compatible in-memory database for every test. */
export async function createTestDatabase(): Promise<Pool> {
  const memoryDb = newDb();
  const adapter = memoryDb.adapters.createPg();
  const db = new adapter.Pool();
  await initializeDatabase(db);
  return db;
}

/** Fresh app + fresh in-memory database for every test. */
export async function createTestContext(): Promise<TestContext> {
  const db = await createTestDatabase();
  const clock = new FakeClock(new Date('2026-01-01T00:00:00.000Z'));
  const app = createApp({ db, clock, jwtSecret: 'test-secret', jwtExpiresIn: '1h' });
  await seedAdmin(db, ADMIN_EMAIL, ADMIN_PASSWORD);
  return { app, db, clock };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

let userCounter = 0;

export async function registerUser(ctx: TestContext, overrides: Record<string, unknown> = {}) {
  userCounter += 1;
  const payload = {
    name: `Test User ${userCounter}`,
    email: `user${userCounter}@test.dev`,
    password: 'Passw0rd!',
    ...overrides,
  };
  const res = await request(ctx.app).post('/api/auth/register').send(payload);
  const login = await request(ctx.app)
    .post('/api/auth/login')
    .send({ email: payload.email, password: payload.password });
  return { payload, register: res, token: login.body.token as string, user: login.body.user };
}

export async function loginAdmin(ctx: TestContext): Promise<string> {
  const res = await request(ctx.app)
    .post('/api/auth/login')
    .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  return res.body.token as string;
}

export function eventPayload(overrides: Record<string, unknown> = {}) {
  return {
    code: 'EVT-001',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    dateTime: '2026-03-01T18:00:00.000Z',
    price: 50,
    seatsAvailable: 100,
    ...overrides,
  };
}

export async function createEvent(
  ctx: TestContext,
  adminToken: string,
  overrides: Record<string, unknown> = {},
) {
  const res = await request(ctx.app)
    .post('/api/events')
    .set(bearer(adminToken))
    .send(eventPayload(overrides));
  return res.body as { id: number; seatsAvailable: number; [key: string]: unknown };
}
