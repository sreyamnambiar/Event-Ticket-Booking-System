import { Router } from 'express';
import { AuthService } from '../services/authService';
import { loginSchema, parse, registerSchema } from '../validation/schemas';
import { asyncHandler } from './asyncHandler';

export function authRoutes(authService: AuthService): Router {
  const router = Router();

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      const input = parse(registerSchema, req.body);
      const user = await authService.register(input);
      res.status(201).json({ user });
    }),
  );

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const { email, password } = parse(loginSchema, req.body);
      res.json(await authService.login(email, password));
    }),
  );

  return router;
}
