import { eq } from 'drizzle-orm';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { db } from '../db/client.js';
import { businesses, businessMembers, users } from '../db/schema.js';
import { AppError } from './errorHandler.js';

export type MemberRole = 'owner' | 'staff';

export interface AuthContext {
  userId: string;
  email: string;
  name: string;
  businessId: string;
  role: MemberRole;
  businessName: string;
  businessSlug: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthContext;
  }
}

export interface JwtPayload {
  sub: string;
  businessId: string;
  role: MemberRole;
}

export const AUTH_COOKIE_NAME = 'bizassist_token';

export function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    return token.length > 0 ? token : null;
  }
  return null;
}

/**
 * Resolves user + active business membership from DB so tenant scope (businessId)
 * and role are always authoritative and never trusted from request payloads.
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    } catch {
      throw new AppError(401, 'INVALID_TOKEN', 'Session expired or invalid. Please log in again.');
    }

    const rows = await db
      .select({
        userId: users.id,
        email: users.email,
        name: users.name,
        businessId: businessMembers.businessId,
        role: businessMembers.role,
        businessName: businesses.name,
        businessSlug: businesses.slug,
      })
      .from(businessMembers)
      .innerJoin(users, eq(businessMembers.userId, users.id))
      .innerJoin(businesses, eq(businessMembers.businessId, businesses.id))
      .where(eq(users.id, decoded.sub))
      .limit(1);

    const member = rows[0];
    if (!member) {
      throw new AppError(401, 'MEMBERSHIP_NOT_FOUND', 'No active business membership found.');
    }

    // Also verify the token's businessId matches the DB membership row.
    if (decoded.businessId && member.businessId !== decoded.businessId) {
      throw new AppError(403, 'TENANT_MISMATCH', 'Token business scope mismatch.');
    }

    req.auth = {
      userId: member.userId,
      email: member.email,
      name: member.name,
      businessId: member.businessId,
      role: member.role,
      businessName: member.businessName,
      businessSlug: member.businessSlug,
    };
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: MemberRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required.'));
      return;
    }
    if (!allowedRoles.includes(req.auth.role)) {
      next(
        new AppError(
          403,
          'FORBIDDEN',
          `This action requires one of the following roles: ${allowedRoles.join(', ')}.`,
        ),
      );
      return;
    }
    next();
  };
}
