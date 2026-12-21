import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { embedDocumentText } from '../ai/embedding.service.js';
import { db, pool } from './client.js';
import {
  businessDocuments,
  businesses,
  businessMembers,
  documentChunks,
  enquiries,
  feedback,
  feedbackAnalysis,
  generatedReplies,
  products,
  promotionalDrafts,
  users,
} from './schema.js';
import {
  DEMO_BUSINESS,
  DEMO_ENQUIRIES,
  DEMO_FEEDBACK,
  DEMO_KNOWLEDGE_DOCS,
  DEMO_PRODUCTS,
} from './seedData.js';
import { chunkText } from '../utils/chunker.js';
import { cleanText } from '../utils/textCleaner.js';

export async function seedDemoBusiness(options?: { forceReset?: boolean }) {
  const existingBiz = await db
    .select()
    .from(businesses)
    .where(eq(businesses.slug, DEMO_BUSINESS.slug))
    .limit(1);

  if (existingBiz[0] && !options?.forceReset) {
    console.log('Demo business already seeded (kaveri-hardware). Use reset-demo to recreate.');
    return existingBiz[0].id;
  }

  if (existingBiz[0] && options?.forceReset) {
    const bizId = existingBiz[0].id;
    await db.delete(businesses).where(eq(businesses.id, bizId));
    await db.delete(users).where(eq(users.email, 'owner@kaverihardware.example'));
    await db.delete(users).where(eq(users.email, 'staff@kaverihardware.example'));
  }

  const businessId = crypto.randomUUID();
  const ownerId = crypto.randomUUID();
  const staffId = crypto.randomUUID();

  const ownerHash = await bcrypt.hash('DemoOwner123!', 10);
  const staffHash = await bcrypt.hash('DemoStaff123!', 10);

  await db.insert(businesses).values({
    id: businessId,
    ...DEMO_BUSINESS,
    isSampleData: true,
  });

  await db.insert(users).values([
    {
      id: ownerId,
      name: 'Karthik Sundaram (Demo Owner)',
      email: 'owner@kaverihardware.example',
      passwordHash: ownerHash,
    },
    {
      id: staffId,
      name: 'Priya Dharshini (Demo Staff)',
      email: 'staff@kaverihardware.example',
      passwordHash: staffHash,
    },
  ]);

  await db.insert(businessMembers).values([
    { id: crypto.randomUUID(), businessId, userId: ownerId, role: 'owner' },
    { id: crypto.randomUUID(), businessId, userId: staffId, role: 'staff' },
  ]);

  const productIds: string[] = [];
  for (const p of DEMO_PRODUCTS) {
    const id = crypto.randomUUID();
    productIds.push(id);
    await db.insert(products).values({
      id,
      businessId,
      name: p.name,
      category: p.category,
      description: p.description,
      purchasePrice: p.purchasePrice.toFixed(2),
      sellingPrice: p.sellingPrice.toFixed(2),
      mrp: p.mrp.toFixed(2),
      stockQuantity: p.stockQuantity,
      isAvailable: p.isAvailable,
      isSampleData: true,
    });
  }

  for (const doc of DEMO_KNOWLEDGE_DOCS) {
    const docId = crypto.randomUUID();
    const cleaned = cleanText(doc.content);
    await db.insert(businessDocuments).values({
      id: docId,
      businessId,
      title: doc.title,
      docType: doc.docType,
      question: doc.question,
      content: cleaned,
      isSampleData: true,
    });

    const combined = doc.question ? `Question: ${doc.question}\nAnswer: ${cleaned}` : cleaned;
    const chunks = chunkText(doc.title, combined, { targetSize: 650, maxSize: 800, overlap: 80 });
    for (const chunk of chunks) {
      try {
        const emb = await embedDocumentText(businessId, chunk.title, chunk.text);
        await db.insert(documentChunks).values({
          id: crypto.randomUUID(),
          businessId,
          documentId: docId,
          title: chunk.title,
          chunkIndex: chunk.index,
          chunkText: chunk.text,
          embedding: emb,
          embeddingDim: emb.length,
        });
      } catch (err) {
        console.warn(`Warning: failed to embed chunk for "${doc.title}":`, err instanceof Error ? err.message : err);
      }
    }
  }

  const now = Date.now();
  for (let i = 0; i < DEMO_ENQUIRIES.length; i++) {
    const e = DEMO_ENQUIRIES[i]!;
    const enqId = crypto.randomUUID();
    const createdAt = new Date(now - e.hoursAgo * 3600_000);
    const isResolved = e.status === 'resolved';
    const firstApprovedAt = isResolved ? new Date(createdAt.getTime() + 6 * 60_000) : null;

    await db.insert(enquiries).values({
      id: enqId,
      businessId,
      customerName: e.customerName,
      customerContact: e.customerContact,
      message: e.message,
      source: e.source,
      category: e.category,
      priority: e.priority,
      language: e.language,
      status: e.status,
      aiSummary: e.aiSummary,
      needsHumanReview: e.needsHumanReview,
      firstApprovedAt,
      isSampleData: true,
      createdAt,
    });

    if (isResolved) {
      const sampleReplyText =
        e.category === 'return_request'
          ? 'Vanakkam! Unopened items with original bill can be exchanged or returned within 7 days. Please bring the invoice to our Thillai Nagar counter.'
          : e.category === 'general_enquiry'
            ? 'Vanakkam! We are open Sunday from 9:30 AM to 1:30 PM, and Mon–Sat 8:30 AM to 8:30 PM.'
            : 'Hello! Yes, Jaquar Brass Angle Cock includes the wall flange and carries standard manufacturer warranty support with your bill.';
      await db.insert(generatedReplies).values({
        id: crypto.randomUUID(),
        businessId,
        enquiryId: enqId,
        draftText: sampleReplyText,
        editedText: i % 2 === 0 ? `${sampleReplyText} Thank you!` : null,
        language: e.language,
        tone: 'polite, warm, concise',
        status: 'approved',
        wasEdited: i % 2 === 0,
        missingFacts: [],
        sources: [],
        needsHumanFollowup: false,
        approvedBy: ownerId,
        approvedAt: firstApprovedAt,
      });
    }
  }

  for (const f of DEMO_FEEDBACK) {
    const fbId = crypto.randomUUID();
    const createdAt = new Date(now - f.daysAgo * 24 * 3600_000);
    await db.insert(feedback).values({
      id: fbId,
      businessId,
      customerName: f.customerName,
      message: f.message,
      source: 'sample_data',
      rating: f.rating,
      isSampleData: true,
      createdAt,
    });
    await db.insert(feedbackAnalysis).values({
      id: crypto.randomUUID(),
      businessId,
      feedbackId: fbId,
      sentiment: f.sentiment,
      themes: f.themes,
      summary: f.summary,
      improvementSuggestion: f.suggestion,
    });
  }

  await db.insert(promotionalDrafts).values([
    {
      id: crypto.randomUUID(),
      businessId,
      productId: productIds[0] ?? null,
      title: 'Finolex PVC Pipe Stock Update (SAMPLE)',
      contentType: 'whatsapp_promo',
      targetAudience: 'Local plumbers & contractors in Trichy',
      language: 'english',
      tone: 'friendly and clear',
      verifiedDiscount: null,
      draftText:
        'Vanakkam! Finolex PVC Pipe 1 inch (3m) is currently in stock at Kaveri Hardware & Plumbing Supplies (SAMPLE DATA) for INR 280 per length. Visit us at 42 Thillai Nagar Main Road or message us to check bulk availability.',
      createdBy: ownerId,
    },
    {
      id: crypto.randomUUID(),
      businessId,
      productId: productIds[3] ?? null,
      title: 'UltraTech Cement Same-Day Local Delivery (SAMPLE)',
      contentType: 'customer_announcement',
      targetAudience: 'Home builders within 10 km',
      language: 'tanglish',
      tone: 'helpful',
      verifiedDiscount: null,
      draftText:
        'Vanakkam! UltraTech OPC Cement 50kg bag INR 395 ku Kaveri Hardware la available irukku. 4:00 PM munnadi confirm panna same-day local delivery (INR 2,000 ku mela free delivery within 10 km). Call or WhatsApp pannunga!',
      createdBy: ownerId,
    },
  ]);

  console.log('Seeded SAMPLE DATA for Kaveri Hardware & Plumbing Supplies successfully.');
  return businessId;
}

const isDirectRun = process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js');
if (isDirectRun) {
  seedDemoBusiness({ forceReset: false })
    .then(async () => {
      await pool.end();
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await pool.end();
      process.exit(1);
    });
}
