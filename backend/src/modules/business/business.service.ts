import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { AppError } from '../../middleware/errorHandler.js';
import { recordAuditLog } from '../../utils/audit.js';
import { businessRepository } from './business.repository.js';
import type { AddMemberInput, UpdateBusinessInput } from './business.schemas.js';

export const businessService = {
  async getBusiness(businessId: string) {
    const business = await businessRepository.findById(businessId);
    if (!business) {
      throw new AppError(404, 'BUSINESS_NOT_FOUND', 'Business profile not found.');
    }
    return business;
  },

  async updateBusiness(businessId: string, userId: string, input: UpdateBusinessInput) {
    const conflict = await businessRepository.findSlugConflict(input.slug, businessId);
    if (conflict) {
      throw new AppError(409, 'SLUG_TAKEN', 'This public business slug is already in use.');
    }

    const updated = await businessRepository.update(businessId, input);
    await recordAuditLog({
      businessId,
      userId,
      action: 'BUSINESS_UPDATED',
      entityType: 'business',
      entityId: businessId,
    });
    return updated;
  },

  async listMembers(businessId: string) {
    return businessRepository.listMembers(businessId);
  },

  async addMember(businessId: string, actorUserId: string, input: AddMemberInput) {
    const existingUser = await businessRepository.findUserByEmail(input.email);
    if (existingUser) {
      const existingMembership = await businessRepository.findAnyMembershipForUser(existingUser.id);
      if (existingMembership) {
        throw new AppError(
          409,
          'USER_ALREADY_ASSIGNED',
          'A user with this email already belongs to a business workspace.',
        );
      }
    }

    const userId = crypto.randomUUID();
    const memberId = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(input.password, 10);

    await businessRepository.createUserAndMember({
      userId,
      memberId,
      businessId,
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
    });

    await recordAuditLog({
      businessId,
      userId: actorUserId,
      action: 'MEMBER_ADDED',
      entityType: 'business_member',
      entityId: memberId,
      metadata: { role: input.role },
    });

    return {
      id: memberId,
      userId,
      name: input.name,
      email: input.email.toLowerCase(),
      role: input.role,
    };
  },

  async removeMember(businessId: string, actorUserId: string, memberId: string) {
    const member = await businessRepository.findMemberByIdInBusiness(memberId, businessId);
    if (!member) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Team member not found.');
    }

    const allMembers = await businessRepository.listMembers(businessId);
    const owners = allMembers.filter((m) => m.role === 'owner');
    if (member.role === 'owner' && owners.length <= 1) {
      throw new AppError(
        400,
        'LAST_OWNER_REQUIRED',
        'Cannot remove the last owner of the business.',
      );
    }

    await businessRepository.deleteMember(memberId, businessId);
    await recordAuditLog({
      businessId,
      userId: actorUserId,
      action: 'MEMBER_REMOVED',
      entityType: 'business_member',
      entityId: memberId,
    });
  },
};
