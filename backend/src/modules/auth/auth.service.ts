import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { AppError } from '../../middleware/errorHandler.js';
import { signAuthToken } from '../../middleware/auth.js';
import { recordAuditLog } from '../../utils/audit.js';
import { authRepository } from './auth.repository.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return base || 'local-business';
}

export const authService = {
  async register(input: RegisterInput) {
    const existing = await authRepository.findUserByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');
    }

    const baseSlug = slugify(input.businessName);
    let slug = baseSlug;
    if (await authRepository.slugExists(slug)) {
      slug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
    }

    const userId = crypto.randomUUID();
    const businessId = crypto.randomUUID();
    const memberId = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(input.password, 10);

    await authRepository.createOwnerAccount({
      userId,
      name: input.name,
      email: input.email,
      passwordHash,
      businessId,
      businessName: input.businessName,
      slug,
      category: input.businessCategory,
      whatsappNumber: input.whatsappNumber,
      memberId,
    });

    await recordAuditLog({
      businessId,
      userId,
      action: 'AUTH_REGISTER',
      entityType: 'business',
      entityId: businessId,
    });

    const membership = await authRepository.findMembershipWithBusiness(userId);
    const token = signAuthToken({ sub: userId, businessId, role: 'owner' });

    return {
      token,
      user: { id: userId, name: input.name, email: input.email.toLowerCase() },
      role: 'owner' as const,
      business: membership?.business ?? null,
    };
  },

  async login(input: LoginInput) {
    const user = await authRepository.findUserByEmail(input.email);
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const passwordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordValid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const membership = await authRepository.findMembershipWithBusiness(user.id);
    if (!membership) {
      throw new AppError(403, 'NO_BUSINESS_MEMBERSHIP', 'Account is not linked to any business.');
    }

    const token = signAuthToken({
      sub: user.id,
      businessId: membership.business.id,
      role: membership.role,
    });

    await recordAuditLog({
      businessId: membership.business.id,
      userId: user.id,
      action: 'AUTH_LOGIN',
      entityType: 'user',
      entityId: user.id,
    });

    return {
      token,
      user: { id: user.id, name: user.name, email: user.email },
      role: membership.role,
      business: membership.business,
    };
  },

  async getMe(userId: string) {
    const membership = await authRepository.findMembershipWithBusiness(userId);
    if (!membership) {
      throw new AppError(404, 'MEMBERSHIP_NOT_FOUND', 'Business membership not found.');
    }
    return membership;
  },
};
