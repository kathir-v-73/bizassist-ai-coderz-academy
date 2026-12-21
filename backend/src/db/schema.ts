import {
  boolean,
  char,
  double,
  decimal,
  index,
  int,
  json,
  longtext,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';

export interface ReplySourceRef {
  documentId: string;
  title: string;
  chunkText: string;
  score: number;
}

export interface EvalCaseResult {
  id: string;
  message: string;
  expectedCategory: string;
  expectedLanguage: string;
  expectedPriority: string;
  actualCategory: string;
  actualLanguage: string;
  actualPriority: string;
  categoryMatch: boolean;
  languageMatch: boolean;
  priorityMatch: boolean;
  passed: boolean;
  notes?: string;
}

export const users = mysqlTable(
  'users',
  {
    id: char('id', { length: 36 }).primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    email: varchar('email', { length: 191 }).notNull(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [uniqueIndex('users_email_uq').on(table.email)],
);

export const businesses = mysqlTable(
  'businesses',
  {
    id: char('id', { length: 36 }).primaryKey(),
    name: varchar('name', { length: 160 }).notNull(),
    slug: varchar('slug', { length: 120 }).notNull(),
    category: varchar('category', { length: 100 }).notNull(),
    description: text('description'),
    address: text('address'),
    phone: varchar('phone', { length: 40 }),
    email: varchar('email', { length: 191 }),
    openingHours: text('opening_hours'),
    deliveryPolicy: text('delivery_policy'),
    returnPolicy: text('return_policy'),
    paymentMethods: json('payment_methods').$type<string[]>().notNull(),
    supportedLanguages: json('supported_languages').$type<string[]>().notNull(),
    preferredReplyTone: varchar('preferred_reply_tone', { length: 64 })
      .notNull()
      .default('polite, concise, helpful'),
    whatsappNumber: varchar('whatsapp_number', { length: 40 }),
    overdueHours: int('overdue_hours').notNull().default(4),
    isSampleData: boolean('is_sample_data').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [uniqueIndex('businesses_slug_uq').on(table.slug)],
);

export const businessMembers = mysqlTable(
  'business_members',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 })
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    userId: char('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: mysqlEnum('role', ['owner', 'staff']).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('business_members_biz_user_uq').on(table.businessId, table.userId),
    index('business_members_user_idx').on(table.userId),
  ],
);

export const products = mysqlTable(
  'products',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 })
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 180 }).notNull(),
    category: varchar('category', { length: 100 }).notNull(),
    description: text('description'),
    // Purchase price is strictly owner-only and must never be sent to AI or customers.
    purchasePrice: decimal('purchase_price', { precision: 10, scale: 2 }),
    sellingPrice: decimal('selling_price', { precision: 10, scale: 2 }).notNull(),
    mrp: decimal('mrp', { precision: 10, scale: 2 }),
    stockQuantity: int('stock_quantity').notNull().default(0),
    isAvailable: boolean('is_available').notNull().default(true),
    imageUrl: varchar('image_url', { length: 500 }),
    isSampleData: boolean('is_sample_data').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index('products_business_idx').on(table.businessId),
    index('products_biz_category_idx').on(table.businessId, table.category),
    index('products_biz_name_idx').on(table.businessId, table.name),
  ],
);

export const enquiries = mysqlTable(
  'enquiries',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 })
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    customerName: varchar('customer_name', { length: 120 }),
    customerContact: varchar('customer_contact', { length: 120 }),
    message: text('message').notNull(),
    source: mysqlEnum('source', ['manual', 'public_form', 'whatsapp_paste'])
      .notNull()
      .default('manual'),
    category: mysqlEnum('category', [
      'product_enquiry',
      'price_enquiry',
      'availability_enquiry',
      'delivery_enquiry',
      'order_issue',
      'return_request',
      'complaint',
      'general_enquiry',
      'unclassified',
    ])
      .notNull()
      .default('unclassified'),
    priority: mysqlEnum('priority', ['low', 'medium', 'high']).notNull().default('medium'),
    language: mysqlEnum('language', ['english', 'tamil', 'tanglish', 'other'])
      .notNull()
      .default('english'),
    status: mysqlEnum('status', ['new', 'pending', 'in_progress', 'resolved', 'rejected'])
      .notNull()
      .default('new'),
    aiSummary: text('ai_summary'),
    assignedTo: char('assigned_to', { length: 36 }).references(() => users.id, {
      onDelete: 'set null',
    }),
    notes: text('notes'),
    needsHumanReview: boolean('needs_human_review').notNull().default(false),
    possibleDuplicateOf: char('possible_duplicate_of', { length: 36 }),
    firstApprovedAt: timestamp('first_approved_at'),
    isSampleData: boolean('is_sample_data').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index('enquiries_business_idx').on(table.businessId),
    index('enquiries_biz_status_idx').on(table.businessId, table.status),
    index('enquiries_biz_category_idx').on(table.businessId, table.category),
    index('enquiries_biz_priority_idx').on(table.businessId, table.priority),
    index('enquiries_biz_created_idx').on(table.businessId, table.createdAt),
  ],
);

export const enquiryClassifications = mysqlTable(
  'enquiry_classifications',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 })
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    enquiryId: char('enquiry_id', { length: 36 })
      .notNull()
      .references(() => enquiries.id, { onDelete: 'cascade' }),
    category: varchar('category', { length: 64 }).notNull(),
    intent: varchar('intent', { length: 180 }).notNull(),
    priority: mysqlEnum('priority', ['low', 'medium', 'high']).notNull(),
    language: mysqlEnum('language', ['english', 'tamil', 'tanglish', 'other']).notNull(),
    productName: varchar('product_name', { length: 180 }),
    matchedProductId: char('matched_product_id', { length: 36 }).references(() => products.id, {
      onDelete: 'set null',
    }),
    summary: text('summary').notNull(),
    confidence: double('confidence').notNull(),
    needsHumanReview: boolean('needs_human_review').notNull().default(false),
    reason: varchar('reason', { length: 300 }).notNull(),
    status: mysqlEnum('status', ['classified', 'unclassified', 'failed']).notNull(),
    modelUsed: varchar('model_used', { length: 80 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    uniqueIndex('enquiry_classifications_enquiry_uq').on(table.enquiryId),
    index('enquiry_classifications_biz_idx').on(table.businessId),
  ],
);

export const generatedReplies = mysqlTable(
  'generated_replies',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 })
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    enquiryId: char('enquiry_id', { length: 36 })
      .notNull()
      .references(() => enquiries.id, { onDelete: 'cascade' }),
    draftText: text('draft_text').notNull(),
    editedText: text('edited_text'),
    language: varchar('language', { length: 32 }).notNull().default('english'),
    tone: varchar('tone', { length: 100 }),
    status: mysqlEnum('status', ['draft', 'approved', 'rejected']).notNull().default('draft'),
    wasEdited: boolean('was_edited').notNull().default(false),
    missingFacts: json('missing_facts').$type<string[]>().notNull(),
    sources: json('sources').$type<ReplySourceRef[]>().notNull(),
    needsHumanFollowup: boolean('needs_human_followup').notNull().default(false),
    approvedBy: char('approved_by', { length: 36 }).references(() => users.id, {
      onDelete: 'set null',
    }),
    approvedAt: timestamp('approved_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index('generated_replies_business_idx').on(table.businessId),
    index('generated_replies_enquiry_idx').on(table.enquiryId),
    index('generated_replies_biz_status_idx').on(table.businessId, table.status),
  ],
);

export const businessDocuments = mysqlTable(
  'business_documents',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 })
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 180 }).notNull(),
    docType: mysqlEnum('doc_type', ['text', 'faq', 'policy', 'product_info', 'file_upload'])
      .notNull()
      .default('text'),
    question: text('question'),
    content: longtext('content').notNull(),
    sourceFilename: varchar('source_filename', { length: 255 }),
    isSampleData: boolean('is_sample_data').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [index('business_documents_biz_idx').on(table.businessId)],
);

export const documentChunks = mysqlTable(
  'document_chunks',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 })
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    documentId: char('document_id', { length: 36 })
      .notNull()
      .references(() => businessDocuments.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 180 }).notNull(),
    chunkIndex: int('chunk_index').notNull(),
    chunkText: text('chunk_text').notNull(),
    // Stored as 768-dim float vector JSON array for MySQL 8.0 compatibility with strict SQL tenant isolation.
    embedding: json('embedding').$type<number[]>().notNull(),
    embeddingDim: int('embedding_dim').notNull().default(768),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('document_chunks_biz_idx').on(table.businessId),
    index('document_chunks_biz_doc_idx').on(table.businessId, table.documentId),
  ],
);

export const feedback = mysqlTable(
  'feedback',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 })
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    customerName: varchar('customer_name', { length: 120 }),
    message: text('message').notNull(),
    source: varchar('source', { length: 64 }).notNull().default('manual'),
    rating: int('rating'),
    isSampleData: boolean('is_sample_data').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('feedback_biz_idx').on(table.businessId),
    index('feedback_biz_created_idx').on(table.businessId, table.createdAt),
  ],
);

export const feedbackAnalysis = mysqlTable(
  'feedback_analysis',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 })
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    feedbackId: char('feedback_id', { length: 36 })
      .notNull()
      .references(() => feedback.id, { onDelete: 'cascade' }),
    sentiment: mysqlEnum('sentiment', ['positive', 'neutral', 'negative']).notNull(),
    themes: json('themes').$type<string[]>().notNull(),
    summary: text('summary').notNull(),
    improvementSuggestion: text('improvement_suggestion'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('feedback_analysis_feedback_uq').on(table.feedbackId),
    index('feedback_analysis_biz_idx').on(table.businessId),
  ],
);

export const promotionalDrafts = mysqlTable(
  'promotional_drafts',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 })
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    productId: char('product_id', { length: 36 }).references(() => products.id, {
      onDelete: 'set null',
    }),
    title: varchar('title', { length: 180 }).notNull(),
    contentType: mysqlEnum('content_type', [
      'whatsapp_promo',
      'product_description',
      'social_caption',
      'festival_offer',
      'customer_announcement',
    ]).notNull(),
    targetAudience: varchar('target_audience', { length: 160 }).notNull(),
    language: varchar('language', { length: 32 }).notNull().default('english'),
    tone: varchar('tone', { length: 64 }).notNull().default('warm and clear'),
    verifiedDiscount: varchar('verified_discount', { length: 120 }),
    draftText: text('draft_text').notNull(),
    createdBy: char('created_by', { length: 36 }).references(() => users.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [index('promotional_drafts_biz_idx').on(table.businessId)],
);

export const aiUsageLogs = mysqlTable(
  'ai_usage_logs',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 }).references(() => businesses.id, {
      onDelete: 'set null',
    }),
    feature: varchar('feature', { length: 64 }).notNull(),
    model: varchar('model', { length: 80 }).notNull(),
    inputTokens: int('input_tokens'),
    outputTokens: int('output_tokens'),
    latencyMs: int('latency_ms').notNull(),
    status: mysqlEnum('status', ['success', 'error', 'fallback', 'rate_limited']).notNull(),
    errorCode: varchar('error_code', { length: 80 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('ai_usage_logs_biz_idx').on(table.businessId),
    index('ai_usage_logs_created_idx').on(table.createdAt),
  ],
);

export const auditLogs = mysqlTable(
  'audit_logs',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 })
      .notNull()
      .references(() => businesses.id, { onDelete: 'cascade' }),
    userId: char('user_id', { length: 36 }).references(() => users.id, {
      onDelete: 'set null',
    }),
    action: varchar('action', { length: 100 }).notNull(),
    entityType: varchar('entity_type', { length: 64 }).notNull(),
    entityId: varchar('entity_id', { length: 64 }),
    metadata: json('metadata').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('audit_logs_biz_idx').on(table.businessId),
    index('audit_logs_created_idx').on(table.createdAt),
  ],
);

export const evaluationRuns = mysqlTable(
  'evaluation_runs',
  {
    id: char('id', { length: 36 }).primaryKey(),
    businessId: char('business_id', { length: 36 }).references(() => businesses.id, {
      onDelete: 'set null',
    }),
    modelUsed: varchar('model_used', { length: 80 }).notNull(),
    sampleSize: int('sample_size').notNull(),
    categoryAccuracy: double('category_accuracy').notNull(),
    languageAccuracy: double('language_accuracy').notNull(),
    priorityAccuracy: double('priority_accuracy').notNull(),
    results: json('results').$type<EvalCaseResult[]>().notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('evaluation_runs_created_idx').on(table.createdAt)],
);
