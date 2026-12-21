import { and, eq, ne } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { businesses, businessMembers, users } from '../../db/schema.js';
import type { UpdateBusinessInput } from './business.schemas.js';

export const businessRepository = {
  async findById(businessId: string) {
    const rows = await db
      .select()
      .from(businesses)
      .where(eq(businesses.id, businessId))
      .limit(1);
    return rows[0] ?? null;
  },

  async findSlugConflict(slug: string, excludeBusinessId: string): Promise<boolean> {
    const rows = await db
      .select({ id: businesses.id })
      .from(businesses)
      .where(and(eq(businesses.slug, slug), ne(businesses.id, excludeBusinessId)))
      .limit(1);
    return rows.length > 0;
  },

  async update(businessId: string, data: UpdateBusinessInput) {
    await db
      .update(businesses)
      .set({
        name: data.name,
        slug: data.slug,
        category: data.category,
        description: data.description ?? null,
        address: data.address ?? null,
        phone: data.phone ?? null,
        email: data.email ? data.email : null,
        openingHours: data.openingHours ?? null,
        deliveryPolicy: data.deliveryPolicy ?? null,
        returnPolicy: data.returnPolicy ?? null,
        paymentMethods: data.paymentMethods,
        supportedLanguages: data.supportedLanguages,
        preferredReplyTone: data.preferredReplyTone,
        whatsappNumber: data.whatsappNumber ?? null,
        overdueHours: data.overdueHours,
      })
      .where(eq(businesses.id, businessId));

    return this.findById(businessId);
  },

  async listMembers(businessId: string) {
    return db
      .select({
        id: businessMembers.id,
        userId: users.id,
        name: users.name,
        email: users.email,
        role: businessMembers.role,
        createdAt: businessMembers.createdAt,
      })
      .from(businessMembers)
      .innerJoin(users, eq(businessMembers.userId, users.id))
      .where(eq(businessMembers.businessId, businessId));
  },

  async findUserByEmail(email: string) {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    return rows[0] ?? null;
  },

  async findAnyMembershipForUser(userId: string) {
    const rows = await db
      .select()
      .from(businessMembers)
      .where(eq(businessMembers.userId, userId))
      .limit(1);
    return rows[0] ?? null;
  },

  async createUserAndMember(params: {
    userId: string;
    memberId: string;
    businessId: string;
    name: string;
    email: string;
    passwordHash: string;
    role: 'owner' | 'staff';
  }) {
    await db.transaction(async (tx) => {
      await tx.insert(users).values({
        id: params.userId,
        name: params.name,
        email: params.email.toLowerCase(),
        passwordHash: params.passwordHash,
      });

      await tx.insert(businessMembers).values({
        id: params.memberId,
        businessId: params.businessId,
        userId: params.userId,
        role: params.role,
      });
    });
  },

  async findMemberByIdInBusiness(memberId: string, businessId: string) {
    const rows = await db
      .select()
      .from(businessMembers)
      .where(and(eq(businessMembers.id, memberId), eq(businessMembers.businessId, businessId)))
      .limit(1);
    return rows[0] ?? null;
  },

  async deleteMember(memberId: string, businessId: string) {
    await db
      .delete(businessMembers)
      .where(and(eq(businessMembers.id, memberId), eq(businessMembers.businessId, businessId)));
  },
};
