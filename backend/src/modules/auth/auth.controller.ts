import type { NextFunction, Request, Response } from 'express';
import { env } from '../../config/env.js';
import { AUTH_COOKIE_NAME } from '../../middleware/auth.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import { authService } from './auth.service.js';

function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export const authController = {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = registerSchema.parse(req.body);
      const result = await authService.register(parsed);
      setAuthCookie(res, result.token);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = loginSchema.parse(req.body);
      const result = await authService.login(parsed);
      setAuthCookie(res, result.token);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  },

  async logout(_req: Request, res: Response): Promise<void> {
    res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
    res.status(200).json({ ok: true });
  },

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const membership = await authService.getMe(req.auth!.userId);
      res.status(200).json({
        user: {
          id: req.auth!.userId,
          name: req.auth!.name,
          email: req.auth!.email,
        },
        role: req.auth!.role,
        business: membership.business,
      });
    } catch (err) {
      next(err);
    }
  },
};
