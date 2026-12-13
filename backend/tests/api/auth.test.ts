import request from 'supertest';
import { bearer, createTestContext, registerUser, TestContext, ADMIN_EMAIL, ADMIN_PASSWORD } from '../helpers/testContext';

describe('Auth API', () => {
  let ctx: TestContext;
  beforeEach(async () => {
    ctx = await createTestContext();
  });
  afterEach(async () => ctx.db.end());

  describe('POST /api/auth/register', () => {
    const valid = { name: 'Asha', email: 'asha@test.dev', password: 'Passw0rd!' };

    it('creates a user and never returns the password', async () => {
      const res = await request(ctx.app).post('/api/auth/register').send(valid);

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@test.dev', role: 'user' });
      expect(res.body.user.id).toEqual(expect.any(Number));
      expect(JSON.stringify(res.body)).not.toMatch(/password/i);
    });

    it('stores a hash, not the plain password', async () => {
      await request(ctx.app).post('/api/auth/register').send(valid);
      const { rows } = await ctx.db.query<{ password_hash: string }>(
        'SELECT password_hash FROM users WHERE email = $1',
        [valid.email],
      );
      expect(rows[0]?.password_hash).not.toBe(valid.password);
      expect(rows[0]?.password_hash.length).toBeGreaterThan(20);
    });

    it('treats email as case-insensitive when checking duplicates', async () => {
      await request(ctx.app).post('/api/auth/register').send(valid);
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({ ...valid, email: 'ASHA@test.dev' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_TAKEN');
    });

    it('does not let a caller pick their own role', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/register')
        .send({ ...valid, role: 'admin' });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it.each([
      ['missing name', { ...valid, name: '' }],
      ['bad email', { ...valid, email: 'not-an-email' }],
      ['short password', { ...valid, password: 'abc' }],
    ])('rejects %s', async (_label, body) => {
      const res = await request(ctx.app).post('/api/auth/register').send(body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns a token and the user for valid credentials', async () => {
      const { payload } = await registerUser(ctx);
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: payload.email, password: payload.password });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe(payload.email);
    });

    it('rejects a wrong password', async () => {
      const { payload } = await registerUser(ctx);
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: payload.email, password: 'wrong-password' });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('gives the same error for an unknown email (no user enumeration)', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: 'ghost@test.dev', password: 'whatever123' });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('logs in the seeded admin with the admin role', async () => {
      const res = await request(ctx.app)
        .post('/api/auth/login')
        .send({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });

      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe('admin');
    });
  });

  describe('token protection', () => {
    it('rejects requests with no token', async () => {
      const res = await request(ctx.app).get('/api/bookings/me');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects a malformed token', async () => {
      const res = await request(ctx.app).get('/api/bookings/me').set(bearer('not.a.jwt'));
      expect(res.status).toBe(401);
    });

    it('accepts a valid token', async () => {
      const { token } = await registerUser(ctx);
      const res = await request(ctx.app).get('/api/bookings/me').set(bearer(token));
      expect(res.status).toBe(200);
    });
  });
});
