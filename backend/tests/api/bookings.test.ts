import request from 'supertest';
import {
  bearer,
  createEvent,
  createTestContext,
  loginAdmin,
  registerUser,
  TestContext,
} from '../helpers/testContext';

describe('Bookings API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let alice: Awaited<ReturnType<typeof registerUser>>;
  let bob: Awaited<ReturnType<typeof registerUser>>;
  let event: { id: number; [key: string]: unknown };

  const book = (token: string, eventId: number, body: unknown) =>
    request(ctx.app).post(`/api/events/${eventId}/book`).set(bearer(token)).send(body as object);
  const seatsLeft = async () =>
    (await request(ctx.app).get('/api/events').set(bearer(alice.token))).body.find(
      (e: { id: number }) => e.id === event.id,
    )?.seatsAvailable;

  beforeEach(async () => {
    ctx = await createTestContext();
    adminToken = await loginAdmin(ctx);
    alice = await registerUser(ctx);
    bob = await registerUser(ctx);
    event = await createEvent(ctx, adminToken, { price: 19.99, seatsAvailable: 10 });
  });
  afterEach(async () => ctx.db.end());

  describe('POST /api/events/:id/book', () => {
    it('stores a confirmed booking with the total price and reduces seats', async () => {
      const res = await book(alice.token, event.id, { tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        userId: alice.user.id,
        eventId: event.id,
        tickets: 3,
        totalPrice: 59.97,
        status: 'confirmed',
      });
      expect(new Date(res.body.bookedAt).toISOString()).toBe('2026-01-01T00:00:00.000Z');
      expect(await seatsLeft()).toBe(7);
    });

    it('can take every remaining seat', async () => {
      const res = await book(alice.token, event.id, { tickets: 10 });
      expect(res.status).toBe(201);
      expect(await seatsLeft()).toBe(0);
    });

    it('requires a login', async () => {
      const res = await request(ctx.app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
      expect(res.status).toBe(401);
    });

    it('returns 404 for an unknown event', async () => {
      expect((await book(alice.token, 999, { tickets: 1 })).status).toBe(404);
    });

    describe.each([
      ['zero', { tickets: 0 }],
      ['negative', { tickets: -2 }],
      ['fractional', { tickets: 1.5 }],
      ['a string', { tickets: '2' }],
      ['missing', {}],
    ])('when tickets is %s', (_label, body) => {
      it('rejects the request and leaves seats alone', async () => {
        const res = await book(alice.token, event.id, body);
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
        expect(await seatsLeft()).toBe(10);
      });
    });

    it('rejects more tickets than seats available and leaves seats alone', async () => {
      const res = await book(alice.token, event.id, { tickets: 11 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('NOT_ENOUGH_SEATS');
      expect(res.body.error.message).toMatch(/10/);
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects booking once the event is sold out', async () => {
      await book(alice.token, event.id, { tickets: 10 });
      const res = await book(bob.token, event.id, { tickets: 1 });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('NOT_ENOUGH_SEATS');
    });

    it('rejects booking an event that has already started', async () => {
      ctx.clock.set('2026-03-01T18:00:00.000Z'); // exactly the start time
      const res = await book(alice.token, event.id, { tickets: 1 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('keeps the price from the moment of booking', async () => {
      const first = await book(alice.token, event.id, { tickets: 2 });
      await request(ctx.app).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({ price: 100 });
      const mine = await request(ctx.app).get('/api/bookings/me').set(bearer(alice.token));

      expect(first.body.totalPrice).toBe(39.98);
      expect(mine.body[0].totalPrice).toBe(39.98);
    });

    it('works again after an admin adds seats to a sold-out event', async () => {
      await book(alice.token, event.id, { tickets: 10 });
      await request(ctx.app).post(`/api/events/${event.id}/add-seats`).set(bearer(adminToken)).send({ seats: 5 });

      expect((await book(bob.token, event.id, { tickets: 5 })).status).toBe(201);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('lists only my bookings, newest first, with event details', async () => {
      await book(alice.token, event.id, { tickets: 1 });
      ctx.clock.set('2026-01-02T00:00:00.000Z');
      await book(alice.token, event.id, { tickets: 2 });
      await book(bob.token, event.id, { tickets: 4 });

      const res = await request(ctx.app).get('/api/bookings/me').set(bearer(alice.token));

      expect(res.status).toBe(200);
      expect(res.body.map((b: { tickets: number }) => b.tickets)).toEqual([2, 1]);
      expect(res.body[0].event).toMatchObject({ id: event.id, name: 'Rock Night', venue: 'City Arena' });
    });

    it('marks a confirmed future booking as cancellable', async () => {
      await book(alice.token, event.id, { tickets: 1 });
      const res = await request(ctx.app).get('/api/bookings/me').set(bearer(alice.token));
      expect(res.body[0].cancellable).toBe(true);
    });

    it('marks a booking as not cancellable once the event has started', async () => {
      await book(alice.token, event.id, { tickets: 1 });
      ctx.clock.set('2026-03-02T00:00:00.000Z');
      const res = await request(ctx.app).get('/api/bookings/me').set(bearer(alice.token));
      expect(res.body[0].cancellable).toBe(false);
    });

    it('still shows bookings for events that are no longer listed', async () => {
      await book(alice.token, event.id, { tickets: 1 });
      ctx.clock.set('2026-03-02T00:00:00.000Z');
      const res = await request(ctx.app).get('/api/bookings/me').set(bearer(alice.token));
      expect(res.body).toHaveLength(1);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    let bookingId: number;
    const cancel = (token: string, id = bookingId) =>
      request(ctx.app).post(`/api/bookings/${id}/cancel`).set(bearer(token));

    beforeEach(async () => {
      bookingId = (await book(alice.token, event.id, { tickets: 4 })).body.id;
    });

    it('cancels my booking and returns the tickets to the event', async () => {
      expect(await seatsLeft()).toBe(6);
      const res = await cancel(alice.token);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('cancelled');
      expect(res.body.cancellable).toBe(false);
      expect(await seatsLeft()).toBe(10);
    });

    it("does not let someone else cancel it", async () => {
      const res = await cancel(bob.token);

      expect(res.status).toBe(403);
      expect(await seatsLeft()).toBe(6);
    });

    it('does not let an admin cancel it either', async () => {
      expect((await cancel(adminToken)).status).toBe(403);
    });

    it('cannot be cancelled twice, and seats are only returned once', async () => {
      await cancel(alice.token);
      const res = await cancel(alice.token);

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('ALREADY_CANCELLED');
      expect(await seatsLeft()).toBe(10);
    });

    it('cannot be cancelled after the event has started', async () => {
      ctx.clock.set('2026-03-01T18:00:00.000Z');
      const res = await cancel(alice.token);

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('returns 404 for an unknown booking', async () => {
      expect((await cancel(alice.token, 999)).status).toBe(404);
    });

    it('requires a login', async () => {
      const res = await request(ctx.app).post(`/api/bookings/${bookingId}/cancel`);
      expect(res.status).toBe(401);
    });
  });

  describe('deleting events with bookings', () => {
    it('is allowed again once every booking is cancelled', async () => {
      const id = (await book(alice.token, event.id, { tickets: 1 })).body.id;
      await request(ctx.app).post(`/api/bookings/${id}/cancel`).set(bearer(alice.token));

      const res = await request(ctx.app).delete(`/api/events/${event.id}`).set(bearer(adminToken));
      expect(res.status).toBe(204);
    });
  });
});
