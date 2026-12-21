import crypto from 'node:crypto';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { analyzeFeedbackMessage } from '../../ai/feedback.service.js';
import { db } from '../../db/client.js';
import { feedback, feedbackAnalysis } from '../../db/schema.js';
import { AppError } from '../../middleware/errorHandler.js';

export const feedbackModuleService = {
  async listWithAggregates(businessId: string) {
    const rows = await db
      .select({
        id: feedback.id,
        customerName: feedback.customerName,
        message: feedback.message,
        source: feedback.source,
        rating: feedback.rating,
        isSampleData: feedback.isSampleData,
        createdAt: feedback.createdAt,
        sentiment: feedbackAnalysis.sentiment,
        themes: feedbackAnalysis.themes,
        summary: feedbackAnalysis.summary,
        improvementSuggestion: feedbackAnalysis.improvementSuggestion,
      })
      .from(feedback)
      .leftJoin(
        feedbackAnalysis,
        and(eq(feedbackAnalysis.feedbackId, feedback.id), eq(feedbackAnalysis.businessId, businessId)),
      )
      .where(eq(feedback.businessId, businessId))
      .orderBy(desc(feedback.createdAt));

    const sentimentCounts = { positive: 0, neutral: 0, negative: 0, unanalyzed: 0 };
    const themeCounts = new Map<string, number>();
    const suggestionSet = new Set<string>();
    const trendMap = new Map<string, { date: string; positive: number; neutral: number; negative: number }>();

    for (const r of rows) {
      if (r.sentiment === 'positive' || r.sentiment === 'neutral' || r.sentiment === 'negative') {
        sentimentCounts[r.sentiment]++;
        const dateKey = new Date(r.createdAt).toISOString().slice(0, 10);
        const bucket = trendMap.get(dateKey) ?? { date: dateKey, positive: 0, neutral: 0, negative: 0 };
        bucket[r.sentiment]++;
        trendMap.set(dateKey, bucket);
      } else {
        sentimentCounts.unanalyzed++;
      }

      if (Array.isArray(r.themes)) {
        for (const t of r.themes) {
          const norm = t.toLowerCase().trim();
          if (norm) themeCounts.set(norm, (themeCounts.get(norm) ?? 0) + 1);
        }
      }

      if (r.improvementSuggestion && r.sentiment !== 'positive') {
        suggestionSet.add(r.improvementSuggestion);
      }
    }

    const recurringThemes = Array.from(themeCounts.entries())
      .map(([theme, count]) => ({ theme, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const trend = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    return {
      items: rows,
      aggregates: {
        total: rows.length,
        sentimentCounts,
        recurringThemes,
        topSuggestions: Array.from(suggestionSet).slice(0, 5),
        trend,
      },
    };
  },

  async createAndAnalyze(params: {
    businessId: string;
    items: Array<{ customerName?: string | null; message: string; source?: string; rating?: number | null }>;
    analyzeNow?: boolean;
  }) {
    const created: Array<{ id: string; analyzed: boolean; warning?: string }> = [];

    for (const item of params.items) {
      const id = crypto.randomUUID();
      await db.insert(feedback).values({
        id,
        businessId: params.businessId,
        customerName: item.customerName ?? null,
        message: item.message.trim(),
        source: item.source ?? 'manual',
        rating: item.rating ?? null,
      });

      if (params.analyzeNow !== false) {
        try {
          const result = await analyzeFeedbackMessage(params.businessId, item.message);
          await db.insert(feedbackAnalysis).values({
            id: crypto.randomUUID(),
            businessId: params.businessId,
            feedbackId: id,
            sentiment: result.sentiment,
            themes: result.themes,
            summary: result.summary,
            improvementSuggestion: result.improvement_suggestion,
          });
          created.push({ id, analyzed: true });
        } catch (err) {
          created.push({
            id,
            analyzed: false,
            warning: err instanceof Error ? err.message : 'AI analysis unavailable',
          });
        }
      } else {
        created.push({ id, analyzed: false });
      }
    }

    return created;
  },

  async analyzePending(businessId: string) {
    const unanalyzed = await db
      .select({ id: feedback.id, message: feedback.message })
      .from(feedback)
      .leftJoin(feedbackAnalysis, eq(feedbackAnalysis.feedbackId, feedback.id))
      .where(and(eq(feedback.businessId, businessId), isNull(feedbackAnalysis.id)))
      .limit(15);

    let analyzedCount = 0;
    let failedCount = 0;

    for (const item of unanalyzed) {
      try {
        const result = await analyzeFeedbackMessage(businessId, item.message);
        await db.insert(feedbackAnalysis).values({
          id: crypto.randomUUID(),
          businessId,
          feedbackId: item.id,
          sentiment: result.sentiment,
          themes: result.themes,
          summary: result.summary,
          improvementSuggestion: result.improvement_suggestion,
        });
        analyzedCount++;
      } catch {
        failedCount++;
      }
    }

    return { analyzedCount, failedCount, remaining: Math.max(0, unanalyzed.length - analyzedCount) };
  },

  async remove(businessId: string, id: string) {
    const rows = await db
      .select({ id: feedback.id })
      .from(feedback)
      .where(and(eq(feedback.id, id), eq(feedback.businessId, businessId)))
      .limit(1);
    if (!rows[0]) {
      throw new AppError(404, 'FEEDBACK_NOT_FOUND', 'Feedback item not found.');
    }
    await db.delete(feedback).where(and(eq(feedback.id, id), eq(feedback.businessId, businessId)));
  },
};
