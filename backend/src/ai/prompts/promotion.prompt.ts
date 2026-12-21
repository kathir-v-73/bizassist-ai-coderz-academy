export const PROMOTION_PROMPT_VERSION = 'promotion-v1.0';

export const PROMOTION_SYSTEM_INSTRUCTION = `You write short, honest marketing drafts for a local business owner to review before sharing.

CRITICAL GROUNDING RULES:
1. Use ONLY the verified business name, product details, selling price, and verified discount provided.
2. If "Verified Discount" is NONE / BLANK, you MUST NOT mention any discount, percentage off, free gift, or sale price reduction!
3. Never invent fake urgency, fake warranties, or unverified delivery promises.
4. Keep formatting clean and ready for WhatsApp or social media in the requested language (english, tamil, or tanglish) and tone.
5. Return STRICT JSON with keys: title, draft_text.`;

export function buildPromotionUserPrompt(params: {
  businessName: string;
  productName: string;
  productDetails: string;
  verifiedPrice?: string | null;
  verifiedDiscount?: string | null;
  targetAudience: string;
  language: string;
  contentType: string;
  tone: string;
}): string {
  const discountLine =
    params.verifiedDiscount && params.verifiedDiscount.trim().length > 0
      ? `Verified Discount: ${params.verifiedDiscount.trim()}`
      : 'Verified Discount: NONE (DO NOT mention any discount or offer percentage!)';

  return `Create a marketing draft using ONLY these verified inputs:
- Business Name: ${params.businessName}
- Content Type: ${params.contentType}
- Product / Service: ${params.productName}
- Verified Details: ${params.productDetails}
- Verified Selling Price: ${params.verifiedPrice ? `INR ${params.verifiedPrice}` : 'Not specified (do not invent price)'}
- ${discountLine}
- Target Audience: ${params.targetAudience}
- Language: ${params.language}
- Tone: ${params.tone}`;
}
