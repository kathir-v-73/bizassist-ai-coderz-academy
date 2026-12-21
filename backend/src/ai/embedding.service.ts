import { embedText } from './geminiClient.js';

export async function embedDocumentText(businessId: string, title: string, text: string): Promise<number[]> {
  return embedText({
    businessId,
    feature: 'embed_document',
    text: `${title}\n${text}`,
  });
}

export async function embedQueryText(businessId: string, query: string): Promise<number[]> {
  return embedText({
    businessId,
    feature: 'embed_query',
    text: query,
  });
}

export function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    dot += va * vb;
    normA += va * va;
    normB += vb * vb;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return dot / denom;
}
