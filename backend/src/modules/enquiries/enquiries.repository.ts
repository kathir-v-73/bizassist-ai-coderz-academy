import { and, asc, desc, eq, gte, inArray, like, or, sql } from 'drizzle-orm';
import { db } from '../../db/client.js';
import {
  businesses,
  enquiries,
  enquiryClassifications,
  generatedReplies,
  products,
} from '../../db/schema.js';
import type {
  CreateEnquiryInput,
  ListEnquiriesQuery,
  UpdateEnquiryInput,
} from './enquiries.schemas.js';

export const enquiriesRepository = {
  async list(businessId: string, query: ListEnquiriesQuery) {
    const conditions = [eq(enquiries.businessId, businessId)];

    if (query.search) {
      const pattern = `%${query.search}%`;
      conditions.push(
        or(
          like(enquiries.customerName, pattern),
          like(enquiries.customerContact, pattern),
          like(enquiries.message, pattern),
          like(enquiries.aiSummary, pattern),
        )!,
      );
    }

    if (query.status && query.status !== 'all') {
      conditions.push(eq(enquiries.status, query.status as typeof enquiries.$inferSelect.status));
    }
    if (query.category && query.category !== 'all') {
      conditions.push(
        eq(enquiries.category, query.category as typeof enquiries.$inferSelect.category),
      );
    }
    if (query.priority && query.priority !== 'all') {
      conditions.push(
        eq(enquiries.priority, query.priority as typeof enquiries.$inferSelect.priority),
      );
    }
    if (query.language && query.language !== 'all') {
      conditions.push(
        eq(enquiries.language, query.language as typeof enquiries.$inferSelect.language),
      );
    }
    if (query.source && query.source !== 'all') {
      conditions.push(eq(enquiries.source, query.source as typeof enquiries.$inferSelect.source));
    }
    if (query.needsHumanReview === 'true') {
      conditions.push(eq(enquiries.needsHumanReview, true));
    }

    const bizRows = await db
      .select({ overdueHours: businesses.overdueHours })
      .from(businesses)
      .where(eq(businesses.id, businessId))
      .limit(1);
    const overdueHours = bizRows[0]?.overdueHours ?? 4;

    if (query.overdueOnly === 'true') {
      const cutoff = new Date(Date.now() - overdueHours * 3600_000);
      conditions.push(eq(enquiries.priority, 'high'));
      conditions.push(inArray(enquiries.status, ['new', 'pending']));
      conditions.push(sql`${enquiries.createdAt} < ${cutoff}`);
    }

    const whereClause = and(...conditions);
    const sortCol =
      query.sortBy === 'priority'
        ? enquiries.priority
        : query.sortBy === 'status'
          ? enquiries.status
          : enquiries.createdAt;
    const orderBy = query.sortOrder === 'asc' ? asc(sortCol) : desc(sortCol);
    const offset = (query.page - 1) * query.limit;

    const [items, countRows] = await Promise.all([
      db.select().from(enquiries).where(whereClause).orderBy(orderBy).limit(query.limit).offset(offset),
      db.select({ count: sql<number>`count(*)` }).from(enquiries).where(whereClause),
    ]);

    const total = Number(countRows[0]?.count ?? 0);
    return {
      items,
      overdueHours,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  },

  async findById(businessId: string, id: string) {
    const rows = await db
      .select()
      .from(enquiries)
      .where(and(eq(enquiries.id, id), eq(enquiries.businessId, businessId)))
      .limit(1);
    return rows[0] ?? null;
  },

  async findDetail(businessId: string, id: string) {
    const enquiry = await this.findById(businessId, id);
    if (!enquiry) return null;

    const [classifications, replies, bizRows] = await Promise.all([
      db
        .select()
        .from(enquiryClassifications)
        .where(
          and(
            eq(enquiryClassifications.enquiryId, id),
            eq(enquiryClassifications.businessId, businessId),
          ),
        )
        .limit(1),
      db
        .select()
        .from(generatedReplies)
        .where(
          and(eq(generatedReplies.enquiryId, id), eq(generatedReplies.businessId, businessId)),
        )
        .orderBy(desc(generatedReplies.createdAt)),
      db
        .select({ overdueHours: businesses.overdueHours, whatsappNumber: businesses.whatsappNumber })
        .from(businesses)
        .where(eq(businesses.id, businessId))
        .limit(1),
    ]);

    const classification = classifications[0] ?? null;
    let matchedProduct: {
      id: string;
      name: string;
      category: string;
      sellingPrice: string;
      mrp: string | null;
      stockQuantity: number;
      isAvailable: boolean;
    } | null = null;

    if (classification?.matchedProductId) {
      const prodRows = await db
        .select({
          id: products.id,
          name: products.name,
          category: products.category,
          sellingPrice: products.sellingPrice,
          mrp: products.mrp,
          stockQuantity: products.stockQuantity,
          isAvailable: products.isAvailable,
        })
        .from(products)
        .where(
          and(
            eq(products.id, classification.matchedProductId),
            eq(products.businessId, businessId),
          ),
        )
        .limit(1);
      matchedProduct = prodRows[0] ?? null;
    }

    return {
      enquiry,
      classification,
      matchedProduct,
      replies,
      overdueHours: bizRows[0]?.overdueHours ?? 4,
      businessWhatsapp: bizRows[0]?.whatsappNumber ?? null,
    };
  },

  async findRecentForDuplicateCheck(businessId: string) {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600_000);
    return db
      .select({
        id: enquiries.id,
        customerContact: enquiries.customerContact,
        message: enquiries.message,
      })
      .from(enquiries)
      .where(and(eq(enquiries.businessId, businessId), gte(enquiries.createdAt, sevenDaysAgo)))
      .orderBy(desc(enquiries.createdAt))
      .limit(50);
  },

  async create(
    businessId: string,
    id: string,
    input: CreateEnquiryInput,
    possibleDuplicateOf: string | null,
    isSampleData = false,
  ) {
    await db.insert(enquiries).values({
      id,
      businessId,
      customerName: input.customerName ?? null,
      customerContact: input.customerContact ?? null,
      message: input.message,
      source: input.source,
      category: input.category ?? 'unclassified',
      priority: input.priority ?? 'medium',
      language: input.language ?? 'english',
      status: 'new',
      notes: input.notes ?? null,
      possibleDuplicateOf,
      isSampleData,
    });
    return this.findById(businessId, id);
  },

  async update(businessId: string, id: string, input: UpdateEnquiryInput) {
    const patch: Partial<typeof enquiries.$inferInsert> = {};
    if (input.customerName !== undefined) patch.customerName = input.customerName;
    if (input.customerContact !== undefined) patch.customerContact = input.customerContact;
    if (input.category !== undefined) patch.category = input.category;
    if (input.priority !== undefined) patch.priority = input.priority;
    if (input.language !== undefined) patch.language = input.language;
    if (input.status !== undefined) patch.status = input.status;
    if (input.assignedTo !== undefined) patch.assignedTo = input.assignedTo;
    if (input.notes !== undefined) patch.notes = input.notes;
    if (input.needsHumanReview !== undefined) patch.needsHumanReview = input.needsHumanReview;

    await db
      .update(enquiries)
      .set(patch)
      .where(and(eq(enquiries.id, id), eq(enquiries.businessId, businessId)));
    return this.findById(businessId, id);
  },

  async bulkUpdateStatus(
    businessId: string,
    ids: string[],
    status: typeof enquiries.$inferSelect.status,
  ) {
    await db
      .update(enquiries)
      .set({ status })
      .where(and(eq(enquiries.businessId, businessId), inArray(enquiries.id, ids)));
  },

  async remove(businessId: string, id: string) {
    await db.delete(enquiries).where(and(eq(enquiries.id, id), eq(enquiries.businessId, businessId)));
  },

  async findReplyById(businessId: string, replyId: string) {
    const rows = await db
      .select()
      .from(generatedReplies)
      .where(and(eq(generatedReplies.id, replyId), eq(generatedReplies.businessId, businessId)))
      .limit(1);
    return rows[0] ?? null;
  },

  async insertReply(params: {
    id: string;
    businessId: string;
    enquiryId: string;
    draftText: string;
    editedText?: string | null;
    language: string;
    tone?: string | null;
    status: 'draft' | 'approved' | 'rejected';
    wasEdited: boolean;
    missingFacts: string[];
    sources: Array<{ documentId: string; title: string; chunkText: string; score: number }>;
    needsHumanFollowup: boolean;
    approvedBy?: string | null;
    approvedAt?: Date | null;
  }) {
    await db.insert(generatedReplies).values({
      id: params.id,
      businessId: params.businessId,
      enquiryId: params.enquiryId,
      draftText: params.draftText,
      editedText: params.editedText ?? null,
      language: params.language,
      tone: params.tone ?? null,
      status: params.status,
      wasEdited: params.wasEdited,
      missingFacts: params.missingFacts,
      sources: params.sources,
      needsHumanFollowup: params.needsHumanFollowup,
      approvedBy: params.approvedBy ?? null,
      approvedAt: params.approvedAt ?? null,
    });
    return this.findReplyById(params.businessId, params.id);
  },

  async updateReplyEdit(businessId: string, replyId: string, editedText: string) {
    await db
      .update(generatedReplies)
      .set({ editedText, wasEdited: true })
      .where(and(eq(generatedReplies.id, replyId), eq(generatedReplies.businessId, businessId)));
    return this.findReplyById(businessId, replyId);
  },

  async approveReply(params: {
    businessId: string;
    replyId: string;
    enquiryId: string;
    userId: string;
    editedText?: string;
    wasEdited: boolean;
    enquiryStatus: typeof enquiries.$inferSelect.status;
  }) {
    const now = new Date();
    await db.transaction(async (tx) => {
      await tx
        .update(generatedReplies)
        .set({
          ...(params.editedText !== undefined ? { editedText: params.editedText } : {}),
          wasEdited: params.wasEdited,
          status: 'approved',
          approvedBy: params.userId,
          approvedAt: now,
        })
        .where(
          and(
            eq(generatedReplies.id, params.replyId),
            eq(generatedReplies.businessId, params.businessId),
          ),
        );

      const enqRows = await tx
        .select({ firstApprovedAt: enquiries.firstApprovedAt })
        .from(enquiries)
        .where(and(eq(enquiries.id, params.enquiryId), eq(enquiries.businessId, params.businessId)))
        .limit(1);

      await tx
        .update(enquiries)
        .set({
          status: params.enquiryStatus,
          ...(enqRows[0]?.firstApprovedAt ? {} : { firstApprovedAt: now }),
        })
        .where(and(eq(enquiries.id, params.enquiryId), eq(enquiries.businessId, params.businessId)));
    });
    return this.findReplyById(params.businessId, params.replyId);
  },

  async rejectReply(businessId: string, replyId: string) {
    await db
      .update(generatedReplies)
      .set({ status: 'rejected' })
      .where(and(eq(generatedReplies.id, replyId), eq(generatedReplies.businessId, businessId)));
    return this.findReplyById(businessId, replyId);
  },
};
