import { Type, type Schema } from '@google/genai';
import { z } from 'zod';
import { generateStructuredJson } from './geminiClient.js';
import {
  buildFeedbackUserPrompt,
  FEEDBACK_SYSTEM_INSTRUCTION,
} from './prompts/feedback.prompt.js';

const feedbackAnalysisSchema = z.object({
  sentiment: z.enum(['positive', 'neutral', 'negative']),
  themes: z.array(z.string().min(1).max(60)).min(1).max(5),
  summary: z.string().min(1).max(400),
  improvement_suggestion: z.string().min(1).max(400),
});

export type FeedbackAnalysisOutput = z.infer<typeof feedbackAnalysisSchema>;

const feedbackResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    sentiment: { type: Type.STRING, enum: ['positive', 'neutral', 'negative'] },
    themes: { type: Type.ARRAY, items: { type: Type.STRING } },
    summary: { type: Type.STRING },
    improvement_suggestion: { type: Type.STRING },
  },
  required: ['sentiment', 'themes', 'summary', 'improvement_suggestion'],
};

export async function analyzeFeedbackMessage(
  businessId: string,
  message: string,
): Promise<FeedbackAnalysisOutput> {
  const { data } = await generateStructuredJson<FeedbackAnalysisOutput>({
    businessId,
    feature: 'analyse_feedback',
    systemInstruction: FEEDBACK_SYSTEM_INSTRUCTION,
    userPrompt: buildFeedbackUserPrompt(message),
    responseSchema: feedbackResponseSchema,
    zodSchema: feedbackAnalysisSchema,
    temperature: 0.1,
  });

  return {
    ...data,
    themes: data.themes.map((t) => t.toLowerCase().trim()).filter(Boolean),
  };
}
