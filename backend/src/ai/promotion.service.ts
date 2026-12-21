import { Type, type Schema } from '@google/genai';
import { z } from 'zod';
import { generateStructuredJson } from './geminiClient.js';
import {
  buildPromotionUserPrompt,
  PROMOTION_SYSTEM_INSTRUCTION,
} from './prompts/promotion.prompt.js';

const promotionOutputSchema = z.object({
  title: z.string().min(2).max(180),
  draft_text: z.string().min(5).max(3000),
});

export type PromotionOutput = z.infer<typeof promotionOutputSchema>;

const promotionResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    draft_text: { type: Type.STRING },
  },
  required: ['title', 'draft_text'],
};

export async function generatePromotionDraft(params: {
  businessId: string;
  businessName: string;
  productName: string;
  productDetails: string;
  verifiedPrice?: string | null;
  verifiedDiscount?: string | null;
  targetAudience: string;
  language: string;
  contentType: string;
  tone: string;
}): Promise<PromotionOutput> {
  const { data } = await generateStructuredJson<PromotionOutput>({
    businessId: params.businessId,
    feature: 'generate_promotion',
    systemInstruction: PROMOTION_SYSTEM_INSTRUCTION,
    userPrompt: buildPromotionUserPrompt(params),
    responseSchema: promotionResponseSchema,
    zodSchema: promotionOutputSchema,
    temperature: 0.4,
  });

  // Guardrail: when no verified discount is provided, ensure output does not invent "% off" discounts.
  const hasVerifiedDiscount = Boolean(params.verifiedDiscount && params.verifiedDiscount.trim().length > 0);
  if (!hasVerifiedDiscount && /\b\d+%\s*(off|discount|தள்ளுபடி)\b/i.test(data.draft_text)) {
    return {
      title: data.title,
      draft_text: data.draft_text.replace(/\b\d+%\s*(off|discount|தள்ளுபடி)\b/gi, '').trim(),
    };
  }

  return data;
}
