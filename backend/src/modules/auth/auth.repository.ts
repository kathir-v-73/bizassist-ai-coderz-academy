import { eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { businesses, businessMembers, users } from '../../db/schema.js';

export const authRepository = {
  async findUserByEmail(email: string) {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    return rows[0] ?? null;
  },

  async findMembershipWithBusiness(userId: string) {
    const rows = await db
      .select({
        memberId: businessMembers.id,
        role: businessMembers.role,
        business: businesses,
      })
      .from(businessMembers)
      .innerJoin(businesses, eq(businessMembers.businessId, businesses.id))
      .where(eq(businessMembers.userId, userId))
      .limit(1);
    return rows[0] ?? null;
  },

  async slugExists(slug: string): Promise<boolean> {
    const rows = await db
      .select({ id: businesses.id })
      .from(businesses)
      .where(eq(businesses.slug, slug))
      .limit(1);
    return rows.length > 0;
  },

  async createOwnerAccount(params: {
    userId: string;
    name: string;
    email: string;
    passwordHash: string;
    businessId: string;
    businessName: string;
    slug: string;
    category: string;
    whatsappNumber?: string;
    memberId: string;
  }) {
    await db.transaction(async (tx) => {
      await tx.insert(users).values({
        id: params.userId,
        name: params.name,
        email: params.email.toLowerCase(),
        passwordHash: params.passwordHash,
      });

      await tx.insert(businesses).values({
        id: params.businessId,
        name: params.businessName,
        slug: params.slug,
        category: params.category,
        paymentMethods: ['Cash', 'UPI'],
        supportedLanguages: ['English', 'Tamil', 'Tanglish'],
        preferredReplyTone: 'polite, concise, helpful',
        whatsappNumber: params.whatsappNumber ?? null,
        overdueHours: 4,
        isSampleData: false,
      });

      await tx.insert(businessMembers).values({
        id: params.memberId,
        businessId: params.businessId,
        userId: params.userId,
        role: 'owner',
      });
    });
  },
};
