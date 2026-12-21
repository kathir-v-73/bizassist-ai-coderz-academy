# BizAssist AI — System Architecture & Diagrams

> **Database Note:** Originally prototyped around PostgreSQL 16 + `pgvector`, the persistence and vector layer in this repository runs on **MySQL 8.0.41** (`mysql2` + Drizzle ORM `drizzle-orm/mysql2`) to match the local MySQL Workbench development environment. Complete Workbench DDL is provided in [db/workbench_schema.sql](../db/workbench_schema.sql).

## 1. High-Level System Architecture

```mermaid
flowchart LR
    Customer["Customer (WhatsApp / Phone / Public Form /b/:slug)"]
    Owner["Business Owner / Staff"]

    subgraph Frontend["React 18 + Vite (Luxury Business Suite)"]
        UI["Pages: Overview, Enquiries, AI Assistant, KB, Products, Feedback, Marketing, Analytics, Test Lab, Settings"]
        Axios["Axios Client (withCredentials + 401 Interceptor)"]
    end

    subgraph Backend["Express + TypeScript (Strict Mode)"]
        MW["Helmet, CORS, Rate Limit, Pino Redaction, JWT Auth, RBAC, DB Tenant Scope"]
        Mods["REST Modules: auth, business, products, enquiries, replies, knowledge, ai, feedback, promotions, public, analytics, evaluation, dev"]
        AI["AI Services: geminiClient, classifier, reply, embedding, retrieval, rag, feedback, promotion"]
    end

    subgraph DB["MySQL 8.0.41 (bizassist_ai)"]
        Tables["15 Relational Tables (UUID PKs, FKs, business_id Tenant Indexes)"]
        Vec["document_chunks (768-dim JSON Float Embeddings)"]
    end

    subgraph Gemini["Google Gemini (@google/genai)"]
        Gen["gemini-2.5-flash (Structured JSON + Zod)"]
        Emb["gemini-embedding-001 (768 dims, multilingual)"]
    end

    Customer --> UI
    Owner --> UI
    UI --> Axios
    Axios --> MW --> Mods --> AI
    Mods --> Tables
    AI --> Vec
    AI --> Gen
    AI --> Emb
```

## 2. Database Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ business_members : belongs_to
    businesses ||--o{ business_members : has
    businesses ||--o{ products : catalogs
    businesses ||--o{ enquiries : receives
    businesses ||--o{ business_documents : owns
    businesses ||--o{ feedback : collects
    businesses ||--o{ promotional_drafts : drafts
    businesses ||--o{ ai_usage_logs : records
    businesses ||--o{ audit_logs : tracks

    enquiries ||--o| enquiry_classifications : triaged_by
    enquiries ||--o{ generated_replies : drafted_with
    products ||--o{ enquiry_classifications : matched_to
    business_documents ||--o{ document_chunks : chunked_into
    feedback ||--o| feedback_analysis : analyzed_as

    users {
        char36 id PK
        varchar120 name
        varchar191 email UK
        varchar255 password_hash
    }
    businesses {
        char36 id PK
        varchar160 name
        varchar120 slug UK
        varchar100 category
        text delivery_policy
        text return_policy
        json payment_methods
        int overdue_hours
        boolean is_sample_data
    }
    business_members {
        char36 id PK
        char36 business_id FK
        char36 user_id FK
        enum role
    }
    products {
        char36 id PK
        char36 business_id FK
        varchar180 name
        decimal purchase_price "owner-only"
        decimal selling_price
        decimal mrp
        int stock_quantity
        boolean is_available
    }
    enquiries {
        char36 id PK
        char36 business_id FK
        text message
        enum source
        enum category
        enum priority
        enum language
        enum status
        boolean needs_human_review
        timestamp first_approved_at
    }
    enquiry_classifications {
        char36 id PK
        char36 business_id FK
        char36 enquiry_id UK
        varchar64 category
        varchar180 intent
        char36 matched_product_id FK
        double confidence
        boolean needs_human_review
        enum status
    }
    generated_replies {
        char36 id PK
        char36 business_id FK
        char36 enquiry_id FK
        text draft_text
        text edited_text
        enum status
        boolean was_edited
        json missing_facts
        json sources
    }
    business_documents {
        char36 id PK
        char36 business_id FK
        varchar180 title
        enum doc_type
        longtext content
    }
    document_chunks {
        char36 id PK
        char36 business_id FK
        char36 document_id FK
        int chunk_index
        text chunk_text
        json embedding "768-dim floats"
    }
    feedback {
        char36 id PK
        char36 business_id FK
        text message
        int rating
    }
    feedback_analysis {
        char36 id PK
        char36 business_id FK
        char36 feedback_id UK
        enum sentiment
        json themes
        text summary
    }
    promotional_drafts {
        char36 id PK
        char36 business_id FK
        char36 product_id FK
        enum content_type
        varchar120 verified_discount
        text draft_text
    }
    ai_usage_logs {
        char36 id PK
        char36 business_id FK
        varchar64 feature
        varchar80 model
        int latency_ms
        enum status
    }
    audit_logs {
        char36 id PK
        char36 business_id FK
        char36 user_id FK
        varchar100 action
        varchar64 entity_type
    }
```

## 3. Hero Enquiry Workflow

```mermaid
flowchart TD
    A["Enquiry Arrives (Manual / WhatsApp Paste / Public /b/:slug)"] --> B["Zod Validation + Duplicate Check + Save in MySQL"]
    B --> C["AI Classify (Untrusted Data Delimiters + Structured JSON + Zod)"]
    C -->|Valid JSON| D["Safety / Damage / Prompt-Injection Guardrails"]
    C -->|Invalid JSON / Failure| E["1 Repair Retry -> Fallback 'unclassified' + Manual Review Flag"]
    D --> F["Fuzzy Match Product -> Read Live Price & Stock (NO purchasePrice)"]
    F --> G["Tenant-Scoped RAG Retrieval (business_id SQL Filter + Cosine >= 0.55)"]
    G --> H["Generate Grounded Reply Draft + missing_facts Warning"]
    H --> I["Human Review: Edit / Regenerate / Approve / Reject"]
    I --> J["Copy or Open in WhatsApp (wa.me click-to-chat, NEVER auto-sent)"]
    J --> K["Update Status -> Live SQL Analytics Reflect Result"]
```

## 4. Multilingual RAG Pipeline

```mermaid
flowchart LR
    Doc["Policy / FAQ / PDF / TXT"] --> Clean["textCleaner (Preserve Tamil Unicode)"]
    Clean --> Chunk["chunker (650 chars target, 80 char overlap)"]
    Chunk --> Embed["gemini-embedding-001 (768 dims)"]
    Embed --> Store["MySQL document_chunks (business_id scoped)"]

    Q["Query (English / Tamil / Tanglish)"] --> QEmb["gemini-embedding-001 (768 dims)"]
    QEmb --> SQL["SELECT ... WHERE business_id = ?"]
    SQL --> Cos["Deterministic Cosine Similarity (>= 0.55, Top-K=5)"]
    Cos -->|0 matches| NF["Exact Fallback: 'I don't have this information. Please confirm with the business.'"]
    Cos -->|Matches found| LLM["gemini-2.5-flash Grounded Prompt"]
    LLM --> Out["Answer + Cited SourceCards"]
```
