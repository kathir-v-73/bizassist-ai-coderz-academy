import crypto from 'node:crypto';
import { and, desc, eq, sql } from 'drizzle-orm';
import { embedDocumentText } from '../../ai/embedding.service.js';
import { db } from '../../db/client.js';
import { businessDocuments, documentChunks } from '../../db/schema.js';
import { AppError } from '../../middleware/errorHandler.js';
import { recordAuditLog } from '../../utils/audit.js';
import { chunkText } from '../../utils/chunker.js';
import { cleanText } from '../../utils/textCleaner.js';
import type { CreateDocumentInput, UpdateDocumentInput } from './knowledge.schemas.js';

export const knowledgeService = {
  async list(businessId: string) {
    const docs = await db
      .select()
      .from(businessDocuments)
      .where(eq(businessDocuments.businessId, businessId))
      .orderBy(desc(businessDocuments.updatedAt));

    const chunkCounts = await db
      .select({
        documentId: documentChunks.documentId,
        count: sql<number>`count(*)`,
      })
      .from(documentChunks)
      .where(eq(documentChunks.businessId, businessId))
      .groupBy(documentChunks.documentId);

    const countMap = new Map<string, number>();
    for (const row of chunkCounts) {
      countMap.set(row.documentId, Number(row.count));
    }

    return docs.map((d) => ({
      ...d,
      chunkCount: countMap.get(d.id) ?? 0,
    }));
  },

  async findById(businessId: string, id: string) {
    const rows = await db
      .select()
      .from(businessDocuments)
      .where(and(eq(businessDocuments.id, id), eq(businessDocuments.businessId, businessId)))
      .limit(1);
    return rows[0] ?? null;
  },

  async indexDocumentChunks(params: {
    businessId: string;
    documentId: string;
    title: string;
    question?: string | null;
    content: string;
  }): Promise<{ chunkCount: number; warning?: string }> {
    // Always delete existing chunks for this document in this tenant first.
    await db
      .delete(documentChunks)
      .where(
        and(
          eq(documentChunks.documentId, params.documentId),
          eq(documentChunks.businessId, params.businessId),
        ),
      );

    const combinedText = params.question
      ? `Question: ${params.question}\nAnswer: ${params.content}`
      : params.content;

    const chunks = chunkText(params.title, cleanText(combinedText), {
      targetSize: 650,
      maxSize: 800,
      overlap: 80,
    });

    let inserted = 0;
    try {
      for (const chunk of chunks) {
        const embedding = await embedDocumentText(params.businessId, chunk.title, chunk.text);
        await db.insert(documentChunks).values({
          id: crypto.randomUUID(),
          businessId: params.businessId,
          documentId: params.documentId,
          title: chunk.title,
          chunkIndex: chunk.index,
          chunkText: chunk.text,
          embedding,
          embeddingDim: embedding.length,
        });
        inserted++;
      }
      return { chunkCount: inserted };
    } catch (err) {
      return {
        chunkCount: inserted,
        warning:
          err instanceof Error
            ? `Document saved, but embedding failed: ${err.message}`
            : 'Document saved, but embedding is currently unavailable.',
      };
    }
  },

  async create(
    businessId: string,
    userId: string | null,
    input: CreateDocumentInput,
    options?: { sourceFilename?: string | null; isSampleData?: boolean },
  ) {
    const id = crypto.randomUUID();
    await db.insert(businessDocuments).values({
      id,
      businessId,
      title: input.title,
      docType: input.docType,
      question: input.question ?? null,
      content: cleanText(input.content),
      sourceFilename: options?.sourceFilename ?? null,
      isSampleData: options?.isSampleData ?? false,
    });

    const indexed = await this.indexDocumentChunks({
      businessId,
      documentId: id,
      title: input.title,
      question: input.question,
      content: input.content,
    });

    if (userId) {
      await recordAuditLog({
        businessId,
        userId,
        action: 'KNOWLEDGE_CREATED',
        entityType: 'business_document',
        entityId: id,
        metadata: { docType: input.docType, chunkCount: indexed.chunkCount },
      });
    }

    const doc = await this.findById(businessId, id);
    return {
      document: { ...doc!, chunkCount: indexed.chunkCount },
      ...(indexed.warning ? { warning: indexed.warning } : {}),
    };
  },

  async update(businessId: string, userId: string, id: string, input: UpdateDocumentInput) {
    const existing = await this.findById(businessId, id);
    if (!existing) {
      throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Knowledge document not found.');
    }

    const nextTitle = input.title ?? existing.title;
    const nextDocType = input.docType ?? existing.docType;
    const nextQuestion = input.question !== undefined ? input.question : existing.question;
    const nextContent = input.content !== undefined ? cleanText(input.content) : existing.content;

    await db
      .update(businessDocuments)
      .set({
        title: nextTitle,
        docType: nextDocType,
        question: nextQuestion,
        content: nextContent,
      })
      .where(and(eq(businessDocuments.id, id), eq(businessDocuments.businessId, businessId)));

    const indexed = await this.indexDocumentChunks({
      businessId,
      documentId: id,
      title: nextTitle,
      question: nextQuestion,
      content: nextContent,
    });

    await recordAuditLog({
      businessId,
      userId,
      action: 'KNOWLEDGE_UPDATED',
      entityType: 'business_document',
      entityId: id,
      metadata: { chunkCount: indexed.chunkCount },
    });

    const doc = await this.findById(businessId, id);
    return {
      document: { ...doc!, chunkCount: indexed.chunkCount },
      ...(indexed.warning ? { warning: indexed.warning } : {}),
    };
  },

  async remove(businessId: string, userId: string, id: string) {
    const existing = await this.findById(businessId, id);
    if (!existing) {
      throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Knowledge document not found.');
    }
    await db
      .delete(businessDocuments)
      .where(and(eq(businessDocuments.id, id), eq(businessDocuments.businessId, businessId)));
    await recordAuditLog({
      businessId,
      userId,
      action: 'KNOWLEDGE_DELETED',
      entityType: 'business_document',
      entityId: id,
    });
  },
};
