# BizAssist AI — Project Explanation (Challenge Points A–H)

## A. Problem Identified
Small local businesses (hardware shops, boutiques, service providers) handle high volumes of repetitive customer enquiries via WhatsApp, phone, and walk-ins across **English, Tamil, and Tanglish**. Owners lose significant time reading, sorting, and replying inconsistently, while urgent complaints (damaged goods, safety issues, missing items) get buried beneath routine price/stock checks.

## B. Target User
- **Primary:** Small local business owners and their counter/dispatch staff.
- **Secondary:** Customers submitting enquiries through the public link `/b/:slug` or WhatsApp.

## C. Why It Matters
Fast, accurate, consistent replies prevent lost sales, prioritize urgent complaints before reputation damage occurs, and keep staff aligned on verified prices, stock levels, and return/delivery policies without risking hallucinated promises.

## D. Proposed Solution
**BizAssist AI** is a multi-tenant, role-based business assistant featuring:
1. **Enquiry Workbench** — intake (manual, WhatsApp paste, public form `/b/:slug`), duplicate detection, overdue SLA alerts, bulk status updates, and slide-over reply drawer with **Copy** and **Open in WhatsApp (`wa.me`)** click-to-chat.
2. **Verified Live Catalog** — owner/staff product catalog with strict `purchasePrice` hiding from staff and AI prompts.
3. **Multilingual RAG Knowledge Base** — FAQs, policies, and PDF/TXT uploads chunked and embedded (`gemini-embedding-001`, 768 dims) with strict `business_id` SQL isolation.
4. **Feedback Analysis, Marketing Studio & SQL Analytics** — recurring complaint theme extraction, verified-discount marketing drafts, and real MySQL aggregates.
5. **Test & Evidence Lab** — in-app evaluation runner displaying honest metrics, mismatches, and limitations.

## E. AI Contribution (Where AI Helps vs Human Control)
- **AI does:** Multilingual enquiry triage (category, intent, priority, language, product extraction), RAG policy retrieval, grounded WhatsApp reply drafting, feedback sentiment/theme extraction, and verified marketing draft writing.
- **AI does NOT do:** Auto-send messages to customers, invent prices/stock/discounts/delivery dates, override safety flags, or read confidential `purchasePrice` values.
- **Human always stays in control:** Every reply carries an `AI draft – review before sending` badge and requires explicit owner/staff approval.

## F. Tools & Workflow
- **Frontend:** React 18, Vite (JSX), Tailwind CSS ("Luxury Business Suite" design tokens), React Router, Axios, Recharts, Lucide React, `react-hot-toast`.
- **Backend:** Node.js, TypeScript (`strict`), Express, Zod, Drizzle ORM (`mysql2`), JWT (`httpOnly` cookie + Bearer), `bcryptjs`, Helmet, CORS, `express-rate-limit`, Pino (with PII/secret redaction), `multer`, `pdf-parse`, Vitest + Supertest.
- **Database:** MySQL 8.0.41 (adapted from PostgreSQL+pgvector to match local MySQL Workbench; 15 normalized tables, Drizzle migrations + `db/workbench_schema.sql`).
- **AI:** Google Gemini via `@google/genai` (`gemini-2.5-flash` structured JSON + `gemini-embedding-001` 768-dim multilingual embeddings).

## G. Testing & Evidence
Automated Vitest + Supertest integration suite verifies auth/RBAC, tenant isolation, product upload validation, duplicate/overdue logic, all **8 mandatory AI/RAG/security scenario tests**, feedback aggregation, marketing discount guardrails, public honeypot spam protection, and real SQL analytics. Exact results and the 35-item multilingual evaluation metrics are recorded honestly in [TEST_RESULTS.md](TEST_RESULTS.md).

## H. Outcome & Improvement
- Includes a small-demo before/after handling-time comparison (see [TEST_RESULTS.md](TEST_RESULTS.md)) clearly labelled as a small internal demo measurement rather than a proven business ROI claim.
- Includes documented real limitations (small sample size, Tanglish multi-intent ambiguity between price/availability, JSON-vector scan vs native `pgvector` HNSW at scale, free-tier API rate limits) and concrete prompt improvements.
