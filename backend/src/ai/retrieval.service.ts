import { eq } from 'drizzle-orm';
import { env } from '../config/env.js';
import { db } from '../db/client.js';
import { documentChunks } from '../db/schema.js';
import { cosineSimilarity, embedQueryText } from './embedding.service.js';

export interface RetrievedChunk {
  id: string;
  documentId: string;
  title: string;
  chunkText: string;
  score: number;
}

/**
 * Retrieves top-K relevant knowledge chunks for a single tenant.
 * Tenant isolation is enforced strictly inside SQL (`WHERE business_id = ?`).
 * Because MySQL 8.0 does not ship pgvector, cosine similarity over 768-dim
 * embeddings is computed deterministically over that tenant's chunks.
 */
export async function retrieveRelevantChunks(
  businessId: string,
  query: string,
  topK: number = env.RAG_TOP_K,
  threshold: number = env.RAG_SIMILARITY_THRESHOLD,
): Promise<RetrievedChunk[]> {
  const queryEmbedding = await embedQueryText(businessId, query);

  const rows = await db
    .select({
      id: documentChunks.id,
      documentId: documentChunks.documentId,
      title: documentChunks.title,
      chunkText: documentChunks.chunkText,
      embedding: documentChunks.embedding,
    })
    .from(documentChunks)
    .where(eq(documentChunks.businessId, businessId));

  if (rows.length === 0) return [];

  const scored: RetrievedChunk[] = [];
  for (const row of rows) {
    const emb = Array.isArray(row.embedding) ? row.embedding : [];
    const score = cosineSimilarity(queryEmbedding, emb);
    if (score >= threshold) {
      scored.push({
        id: row.id,
        documentId: row.documentId,
        title: row.title,
        chunkText: row.chunkText,
        score: Number(score.toFixed(4)),
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}
