import { and, desc, eq, gte, inArray, lte, sql } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../../db/client.js';
import {
  businesses,
  enquiries,
  enquiryClassifications,
  generatedReplies,
  products,
} from '../../db/schema.js';
import { requireAuth } from '../../middleware/auth.js';
import { feedbackModuleService } from '../feedback/feedback.service.js';

function getDateRangeBounds(range: string, from?: string, to?: string): { start: Date | null; end: Date | null } {
  const now = new Date();
  if (from || to) {
    return {
      start: from ? new Date(from) : null,
      end: to ? new Date(`${to}T23:59:59.999Z`) : null,
    };
  }
  if (range === '7d') {
    return { start: new Date(now.getTime() - 7 * 24 * 3600_000), end: now };
  }
  if (range === 'month') {
    return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: now };
  }
  if (range === 'year') {
    return { start: new Date(now.getFullYear(), 0, 1), end: now };
  }
  return { start: null, end: null };
}

export const analyticsRouter = Router();

analyticsRouter.use(requireAuth);

analyticsRouter.get('/overview', async (req, res, next) => {
  try {
    const businessId = req.auth!.businessId;
    const range = String(req.query.range ?? 'all');
    const from = req.query.from ? String(req.query.from) : undefined;
    const to = req.query.to ? String(req.query.to) : undefined;
    const { start, end } = getDateRangeBounds(range, from, to);

    const enqConditions = [eq(enquiries.businessId, businessId)];
    if (start) enqConditions.push(gte(enquiries.createdAt, start));
    if (end) enqConditions.push(lte(enquiries.createdAt, end));
    const enqWhere = and(...enqConditions);

    const bizRows = await db
      .select({ overdueHours: businesses.overdueHours })
      .from(businesses)
      .where(eq(businesses.id, businessId))
      .limit(1);
    const overdueHours = bizRows[0]?.overdueHours ?? 4;
    const overdueCutoff = new Date(Date.now() - overdueHours * 3600_000);

    const [
      statusRows,
      highPriorityRows,
      reviewRows,
      overdueRows,
      avgReplyRows,
      replyStatsRows,
      recentEnquiries,
      lowStockProducts,
      productCountRows,
    ] = await Promise.all([
      db
        .select({ status: enquiries.status, count: sql<number>`count(*)` })
        .from(enquiries)
        .where(enqWhere)
        .groupBy(enquiries.status),
      db
        .select({ count: sql<number>`count(*)` })
        .from(enquiries)
        .where(and(enqWhere, eq(enquiries.priority, 'high'))),
      db
        .select({ count: sql<number>`count(*)` })
        .from(enquiries)
        .where(and(enqWhere, eq(enquiries.needsHumanReview, true))),
      db
        .select({ count: sql<number>`count(*)` })
        .from(enquiries)
        .where(
          and(
            eq(enquiries.businessId, businessId),
            eq(enquiries.priority, 'high'),
            inArray(enquiries.status, ['new', 'pending']),
            sql`${enquiries.createdAt} < ${overdueCutoff}`,
          ),
        ),
      db
        .select({
          avgMins: sql<number | null>`AVG(TIMESTAMPDIFF(MINUTE, ${enquiries.createdAt}, ${enquiries.firstApprovedAt}))`,
        })
        .from(enquiries)
        .where(and(enqWhere, sql`${enquiries.firstApprovedAt} IS NOT NULL`)),
      db
        .select({
          status: generatedReplies.status,
          wasEdited: generatedReplies.wasEdited,
          count: sql<number>`count(*)`,
        })
        .from(generatedReplies)
        .where(eq(generatedReplies.businessId, businessId))
        .groupBy(generatedReplies.status, generatedReplies.wasEdited),
      db
        .select({
          id: enquiries.id,
          customerName: enquiries.customerName,
          message: enquiries.message,
          category: enquiries.category,
          priority: enquiries.priority,
          language: enquiries.language,
          status: enquiries.status,
          needsHumanReview: enquiries.needsHumanReview,
          createdAt: enquiries.createdAt,
        })
        .from(enquiries)
        .where(eq(enquiries.businessId, businessId))
        .orderBy(desc(enquiries.createdAt))
        .limit(6),
      db
        .select({
          id: products.id,
          name: products.name,
          category: products.category,
          stockQuantity: products.stockQuantity,
          sellingPrice: products.sellingPrice,
        })
        .from(products)
        .where(and(eq(products.businessId, businessId), lte(products.stockQuantity, 10)))
        .orderBy(products.stockQuantity)
        .limit(6),
      db
        .select({ count: sql<number>`count(*)` })
        .from(products)
        .where(eq(products.businessId, businessId)),
    ]);

    const statusCounts: Record<string, number> = {
      new: 0,
      pending: 0,
      in_progress: 0,
      resolved: 0,
      rejected: 0,
    };
    let totalEnquiries = 0;
    for (const r of statusRows) {
      const n = Number(r.count);
      statusCounts[r.status] = n;
      totalEnquiries += n;
    }

    let approvedWithoutEdit = 0;
    let approvedWithEdit = 0;
    let rejected = 0;
    let draft = 0;
    for (const r of replyStatsRows) {
      const n = Number(r.count);
      if (r.status === 'approved' && !r.wasEdited) approvedWithoutEdit += n;
      else if (r.status === 'approved' && r.wasEdited) approvedWithEdit += n;
      else if (r.status === 'rejected') rejected += n;
      else draft += n;
    }
    const decided = approvedWithoutEdit + approvedWithEdit + rejected;
    const acceptanceRatePct =
      decided > 0 ? Math.round(((approvedWithoutEdit + approvedWithEdit) / decided) * 100) : null;

    res.status(200).json({
      totalEnquiries,
      statusCounts,
      highPriorityCount: Number(highPriorityRows[0]?.count ?? 0),
      needsHumanReviewCount: Number(reviewRows[0]?.count ?? 0),
      overdueCount: Number(overdueRows[0]?.count ?? 0),
      avgTimeToFirstApprovedReplyMinutes:
        avgReplyRows[0]?.avgMins !== null && avgReplyRows[0]?.avgMins !== undefined
          ? Math.max(0, Math.round(Number(avgReplyRows[0].avgMins)))
          : null,
      aiDraftAcceptance: {
        approvedWithoutEdit,
        approvedWithEdit,
        rejected,
        draft,
        acceptanceRatePct,
      },
      totalProducts: Number(productCountRows[0]?.count ?? 0),
      lowStockProducts,
      recentEnquiries,
    });
  } catch (err) {
    next(err);
  }
});

analyticsRouter.get('/enquiries', async (req, res, next) => {
  try {
    const businessId = req.auth!.businessId;
    const range = String(req.query.range ?? 'all');
    const from = req.query.from ? String(req.query.from) : undefined;
    const to = req.query.to ? String(req.query.to) : undefined;
    const { start, end } = getDateRangeBounds(range, from, to);

    const conditions = [eq(enquiries.businessId, businessId)];
    if (start) conditions.push(gte(enquiries.createdAt, start));
    if (end) conditions.push(lte(enquiries.createdAt, end));
    const whereClause = and(...conditions);

    const [byCategoryRows, byLanguageRows, overTimeRows, faqRows] = await Promise.all([
      db
        .select({ category: enquiries.category, count: sql<number>`count(*)` })
        .from(enquiries)
        .where(whereClause)
        .groupBy(enquiries.category),
      db
        .select({ language: enquiries.language, count: sql<number>`count(*)` })
        .from(enquiries)
        .where(whereClause)
        .groupBy(enquiries.language),
      db
        .select({
          date: sql<string>`DATE_FORMAT(${enquiries.createdAt}, '%Y-%m-%d')`,
          count: sql<number>`count(*)`,
        })
        .from(enquiries)
        .where(whereClause)
        .groupBy(sql`DATE_FORMAT(${enquiries.createdAt}, '%Y-%m-%d')`)
        .orderBy(sql`DATE_FORMAT(${enquiries.createdAt}, '%Y-%m-%d')`),
      db
        .select({
          intent: enquiryClassifications.intent,
          category: enquiryClassifications.category,
          count: sql<number>`count(*)`,
        })
        .from(enquiryClassifications)
        .where(eq(enquiryClassifications.businessId, businessId))
        .groupBy(enquiryClassifications.intent, enquiryClassifications.category)
        .orderBy(sql`count(*) DESC`)
        .limit(8),
    ]);

    res.status(200).json({
      byCategory: byCategoryRows.map((r) => ({ category: r.category, count: Number(r.count) })),
      byLanguage: byLanguageRows.map((r) => ({ language: r.language, count: Number(r.count) })),
      overTime: overTimeRows.map((r) => ({ date: r.date, count: Number(r.count) })),
      frequentQuestions: faqRows.map((r) => ({
        intent: r.intent,
        category: r.category,
        count: Number(r.count),
      })),
    });
  } catch (err) {
    next(err);
  }
});

analyticsRouter.get('/feedback', async (req, res, next) => {
  try {
    const data = await feedbackModuleService.listWithAggregates(req.auth!.businessId);
    res.status(200).json(data.aggregates);
  } catch (err) {
    next(err);
  }
});
