import request from 'supertest';
import {
  bearer,
  createEvent,
  createTestContext,
  eventPayload,
  loginAdmin,
  registerUser,
  TestContext,
} from '../helpers/testContext';

describe('Events API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = await createTestContext();
    adminToken = await loginAdmin(ctx);
    userToken = (await registerUser(ctx)).token;
  });
  afterEach(async () => ctx.db.end());

  describe('POST /api/events', () => {
    it('lets an admin create an event', async () => {
      const res = await request(ctx.app).post('/api/events').set(bearer(adminToken)).send(eventPayload());

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        code: 'EVT-001',
        name: 'Rock Night',
        venue: 'City Arena',
        category: 'concert',
        price: 50,
        seatsAvailable: 100,
      });
      expect(res.body.id).toEqual(expect.any(Number));
    });

    it('keeps decimal prices exact', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set(bearer(adminToken))
        .send(eventPayload({ price: 19.99 }));
      expect(res.body.price).toBe(19.99);
    });

    it('rejects normal users', async () => {
      const res = await request(ctx.app).post('/api/events').set(bearer(userToken)).send(eventPayload());
      expect(res.status).toBe(403);
    });

    it('rejects anonymous callers', async () => {
      const res = await request(ctx.app).post('/api/events').send(eventPayload());
      expect(res.status).toBe(401);
    });

    it('rejects a duplicate event code with a clear error', async () => {
      await createEvent(ctx, adminToken);
      const res = await request(ctx.app)
        .post('/api/events')
        .set(bearer(adminToken))
        .send(eventPayload({ name: 'Another show' }));

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
      expect(res.body.error.message).toMatch(/EVT-001/);
    });

    it('treats event codes as case-insensitive', async () => {
      await createEvent(ctx, adminToken);
      const res = await request(ctx.app)
        .post('/api/events')
        .set(bearer(adminToken))
        .send(eventPayload({ code: 'evt-001' }));
      expect(res.status).toBe(409);
    });

    it.each([
      ['missing code', { code: '' }],
      ['missing name', { name: '' }],
      ['missing venue', { venue: '' }],
      ['unknown category', { category: 'circus' }],
      ['bad date', { dateTime: 'next friday' }],
      ['negative price', { price: -5 }],
      ['fractional seats', { seatsAvailable: 10.5 }],
      ['negative seats', { seatsAvailable: -1 }],
    ])('rejects %s', async (_label, override) => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set(bearer(adminToken))
        .send(eventPayload(override));
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects an event that is already in the past', async () => {
      const res = await request(ctx.app)
        .post('/api/events')
        .set(bearer(adminToken))
        .send(eventPayload({ dateTime: '2025-12-31T10:00:00.000Z' }));
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('requires a login', async () => {
      const res = await request(ctx.app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('lists upcoming events, soonest first', async () => {
      await createEvent(ctx, adminToken, { code: 'LATE', dateTime: '2026-06-01T10:00:00.000Z' });
      await createEvent(ctx, adminToken, { code: 'SOON', dateTime: '2026-02-01T10:00:00.000Z' });

      const res = await request(ctx.app).get('/api/events').set(bearer(userToken));

      expect(res.status).toBe(200);
      expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATE']);
    });

    it('hides events that have already started', async () => {
      await createEvent(ctx, adminToken, { code: 'GONE', dateTime: '2026-02-01T10:00:00.000Z' });
      await createEvent(ctx, adminToken, { code: 'STAY', dateTime: '2026-06-01T10:00:00.000Z' });
      ctx.clock.set('2026-03-01T00:00:00.000Z');

      const res = await request(ctx.app).get('/api/events').set(bearer(userToken));

      expect(res.body.map((e: { code: string }) => e.code)).toEqual(['STAY']);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await createEvent(ctx, adminToken, {
        code: 'ROCK', name: 'Rock Night', venue: 'City Arena', category: 'concert',
        dateTime: '2026-02-10T18:00:00.000Z', price: 50,
      });
      await createEvent(ctx, adminToken, {
        code: 'TECH', name: 'DevSummit', venue: 'Expo Hall', category: 'conference',
        dateTime: '2026-03-15T09:00:00.000Z', price: 200,
      });
      await createEvent(ctx, adminToken, {
        code: 'CUP', name: 'City Cup Final', venue: 'National Stadium', category: 'sports',
        dateTime: '2026-04-20T15:00:00.000Z', price: 80,
      });
    });

    const search = (query: Record<string, string>) =>
      request(ctx.app).get('/api/events/search').query(query).set(bearer(userToken));
    const codes = (res: request.Response) => res.body.map((e: { code: string }) => e.code);

    it('matches name case-insensitively and partially', async () => {
      expect(codes(await search({ name: 'summit' }))).toEqual(['TECH']);
    });

    it('matches venue', async () => {
      expect(codes(await search({ venue: 'stadium' }))).toEqual(['CUP']);
    });

    it('filters by category', async () => {
      expect(codes(await search({ category: 'concert' }))).toEqual(['ROCK']);
    });

    it('filters by date range (inclusive)', async () => {
      const res = await search({ from: '2026-03-01T00:00:00.000Z', to: '2026-04-20T15:00:00.000Z' });
      expect(codes(res)).toEqual(['TECH', 'CUP']);
    });

    it('filters by price range (inclusive)', async () => {
      expect(codes(await search({ minPrice: '60', maxPrice: '200' }))).toEqual(['TECH', 'CUP']);
    });

    it('combines filters with AND', async () => {
      expect(codes(await search({ venue: 'city', maxPrice: '60' }))).toEqual(['ROCK']);
    });

    it('returns everything upcoming when no filter is given', async () => {
      expect(codes(await search({}))).toEqual(['ROCK', 'TECH', 'CUP']);
    });

    it('does not treat % in a search as a wildcard', async () => {
      expect(codes(await search({ name: '%' }))).toEqual([]);
    });

    it('rejects an inverted price range', async () => {
      const res = await search({ minPrice: '100', maxPrice: '10' });
      expect(res.status).toBe(400);
    });

    it('rejects an inverted date range', async () => {
      const res = await search({ from: '2026-05-01T00:00:00.000Z', to: '2026-04-01T00:00:00.000Z' });
      expect(res.status).toBe(400);
    });

    it('rejects an unknown category', async () => {
      expect((await search({ category: 'circus' })).status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update some fields and leaves the rest alone', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(bearer(adminToken))
        .send({ name: 'Rock Night Reloaded', price: 65.5 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ name: 'Rock Night Reloaded', price: 65.5, venue: 'City Arena', seatsAvailable: 100 });
    });

    it('allows keeping the same code on the same event', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(bearer(adminToken))
        .send({ code: 'EVT-001', venue: 'New Venue' });
      expect(res.status).toBe(200);
    });

    it('rejects a code that belongs to another event', async () => {
      await createEvent(ctx, adminToken, { code: 'A' });
      const b = await createEvent(ctx, adminToken, { code: 'B' });
      const res = await request(ctx.app).put(`/api/events/${b.id}`).set(bearer(adminToken)).send({ code: 'A' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
    });

    it('does not let seats be edited here (use add-seats)', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app)
        .put(`/api/events/${event.id}`)
        .set(bearer(adminToken))
        .send({ seatsAvailable: 5 });
      expect(res.body.seatsAvailable).toBe(100);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).put('/api/events/999').set(bearer(adminToken)).send({ name: 'x' });
      expect(res.status).toBe(404);
    });

    it('rejects invalid values', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({ price: -1 });
      expect(res.status).toBe(400);
    });

    it('is admin only', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(userToken)).send({ name: 'Hacked' });
      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(adminToken));
      expect(res.status).toBe(204);

      const list = await request(ctx.app).get('/api/events').set(bearer(userToken));
      expect(list.body).toEqual([]);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).delete('/api/events/999').set(bearer(adminToken));
      expect(res.status).toBe(404);
    });

    it('is admin only', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(userToken));
      expect(res.status).toBe(403);
    });

    it('refuses to delete an event that still has confirmed bookings', async () => {
      const event = await createEvent(ctx, adminToken);
      await request(ctx.app).post(`/api/events/${event.id}/book`).set(bearer(userToken)).send({ tickets: 1 });

      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(adminToken));

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('adds seats to the event', async () => {
      const event = await createEvent(ctx, adminToken, { seatsAvailable: 10 });
      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(bearer(adminToken))
        .send({ seats: 50 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it.each([[0], [-5], [2.5], ['ten']])('rejects seats = %p', async (seats) => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(bearer(adminToken))
        .send({ seats });
      expect(res.status).toBe(400);
    });

    it('is admin only', async () => {
      const event = await createEvent(ctx, adminToken);
      const res = await request(ctx.app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(bearer(userToken))
        .send({ seats: 5 });
      expect(res.status).toBe(403);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).post('/api/events/999/add-seats').set(bearer(adminToken)).send({ seats: 5 });
      expect(res.status).toBe(404);
    });
  });
});
