# BizAssist AI – AI-Powered Local Business Assistant

**Coderz Academy AI Build Challenge • Project 2**

BizAssist AI helps small local businesses (hardware shops, boutiques, service providers) triage repetitive **English, Tamil, and Tanglish** customer enquiries, verify live product stock/prices from the database, retrieve grounded shop policies via multilingual RAG, and draft polite WhatsApp-ready replies — **with mandatory human review before anything is ever sent.**

> **Database Implementation Note:** The original challenge outline suggested PostgreSQL + `pgvector`. Per the local development environment requirement (**MySQL Workbench**), this repository runs on **MySQL 8.0.41** (`mysql2` + Drizzle ORM `drizzle-orm/mysql2`). All 15 tables are provided in both Drizzle migrations and [db/workbench_schema.sql](db/workbench_schema.sql). Vector embeddings (`768` dims from `gemini-embedding-001`) are stored as JSON float arrays in `document_chunks`, strictly filtered in SQL by `business_id` first and ranked deterministically with cosine similarity in TypeScript.

---

## Features & Modules

### P0 — Core Demo-Critical
- **Auth & RBAC:** Register, login, logout, bcrypt hashing, JWT (`httpOnly` cookie + `Authorization: Bearer`), roles (`owner`, `staff`). Tenant `business_id` always comes from the DB membership row, never the request body.
- **Business Profile & Staff Management:** Policies (delivery, return, payment, hours), WhatsApp number, overdue SLA threshold, public slug, and owner-only team management.
- **Products Catalog:** Full CRUD, server-side search/filter/sort/pagination, validated image uploads (`JPEG/PNG/WebP`, ≤2MB, UUID filenames), owner-only `purchasePrice` (strictly hidden from staff and AI prompts).
- **Enquiries Workbench:** Intake via manual entry, WhatsApp paste, or public form; duplicate detection; overdue high-priority SLA badges; bulk status updates; slide-over drawer with reply history, **Copy**, and **Open in WhatsApp (`wa.me`)** click-to-chat.
- **AI Enquiry Classification:** Google Gemini (`gemini-2.5-flash`) structured JSON + Zod validation + 1 repair retry + deterministic safety/injection guardrails + safe `"unclassified"` fallback.
- **Grounded AI Reply Generation:** Injects live DB product price/stock + business profile + retrieved Knowledge Base chunks; flags `missing_facts` (`"Needs confirmation"`); adds human follow-up alert for complaints; saves every draft/edit/approval version.
- **Multilingual RAG Knowledge Base:** Chunking (650 chars, 80 overlap), `gemini-embedding-001` (768 dims), cross-language English/Tamil/Tanglish retrieval, cited **SourceCards**, exact refusal on low/empty matches.
- **Overview & SQL Analytics Dashboard:** 100% live MySQL aggregates (counts, categories, trends, avg time to first approval, AI draft acceptance rate, low-stock alerts).

### P1 — Enhanced Modules
- **Feedback Analysis:** Single/bulk paste, sentiment & theme extraction, recurring issue charts, improvement suggestions.
- **Marketing Studio:** Verified product auto-fill, strict blank-discount guardrail (never invents discounts), saved drafts.
- **Public Enquiry Form (`/b/:slug`):** Branded safe customer page, rate-limited, Zod validated, honeypot anti-spam field.
- **Test & Evidence Lab (`/test-evidence`):** Live 35-item classifier evaluation runner, per-language stats, mismatch log, and honest caveats.

### P2 — Included Extras
- **PDF / TXT Upload** for Knowledge Base (`.pdf` via `pdf-parse`, `.txt` UTF-8, ≤5MB, MIME + extension validation).
- **English / Tamil UI Label Toggle** in top bar (`Noto Sans Tamil` font loaded globally).
- **Collapsible Dark Sidebar** on desktop + responsive drawer on mobile (`360px+`).
- **Voice Input** (Web Speech API) on Ask Your Business chat.
- **Attention Notifications** popover for overdue/human-review enquiries.

---

## Tech Stack
- **Frontend:** React 18, Vite (JSX), Tailwind CSS ("Luxury Business Suite"), React Router, Axios, Recharts, Lucide React, `react-hot-toast`.
- **Backend:** Node.js, TypeScript (`strict`), Express, Zod, Drizzle ORM (`mysql2`), `jsonwebtoken`, `bcryptjs`, Helmet, CORS, `express-rate-limit`, Pino (with PII/secret redaction), `multer`, `pdf-parse`, Vitest + Supertest.
- **Database:** MySQL 8.0 (`bizassist_ai` + `bizassist_ai_test` + [docker-compose.yml](docker-compose.yml) + [db/workbench_schema.sql](db/workbench_schema.sql)).
- **AI:** Google Gemini via `@google/genai` (`gemini-2.5-flash` + `gemini-embedding-001`, 768 dims).

---

## Quick Start (Local Development)

### 1. Environment Setup
Copy the example env files and fill in your MySQL password and Google Gemini API key (free tier available from Google AI Studio):
```powershell
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
```

### 2. Start MySQL 8.0
Either use your local **MySQL Server 8.0 / MySQL Workbench** (open and run [db/workbench_schema.sql](db/workbench_schema.sql)) **or** start Docker:
```powershell
docker compose up -d
```

### 3. Install, Migrate & Seed Sample Data
```powershell
npm --prefix backend install
npm --prefix frontend install
npm --prefix backend run db:migrate
npm --prefix backend run seed
```

### 4. Run Backend & Frontend
```powershell
npm run dev:backend   # http://localhost:4000 (API health: /api/health)
npm run dev:frontend  # http://localhost:5173
```

### Demo Logins (`SAMPLE DATA` — Fictional Shop)
| Role | Email | Password |
|---|---|---|
| **Owner** | `owner@kaverihardware.example` | `DemoOwner123!` |
| **Staff** | `staff@kaverihardware.example` | `DemoStaff123!` |

Public customer enquiry page: `http://localhost:5173/b/kaveri-hardware`

Reset demo data anytime (dev only):
```powershell
npm --prefix backend run reset-demo
```

---

## Testing & Evaluation Commands
```powershell
npm --prefix backend run typecheck
npm --prefix backend run lint
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix backend test        # 5 test files, 19 tests (live MySQL + Gemini)
npm --prefix backend run eval    # Runs 35-item English/Tamil/Tanglish evaluation
```

### Latest Verified Results
- **Integration & Scenario Tests (1–8 + P1):** `19/19 passed`
- **35-Item Classifier Eval (`gemini-2.5-flash`):** Category **100.0%**, Language **100.0%**, Priority **97.1%** (1 honest mismatch documented in [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md)).

---

## Documentation Suite
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Mermaid diagrams (System, ER, Hero Flow, RAG)
- [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md) — Full test log, eval metrics, limitations & before/after timing
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) — 3–5 minute judge walkthrough
- [docs/PROJECT_EXPLANATION.md](docs/PROJECT_EXPLANATION.md) — Coderz Academy mandatory points A–H
- [docs/LINKEDIN_POST.md](docs/LINKEDIN_POST.md) — Ready-to-edit LinkedIn submission post & screenshot checklist
- [docs/BizAssist_AI_Problem_Solution_Overview.pdf](docs/BizAssist_AI_Problem_Solution_Overview.pdf) — Printable PDF overview

---

## Responsible AI & Free-Tier Limits
- **Human-in-the-loop:** Nothing is auto-sent. Every draft carries `"AI draft – review before sending"`.
- **Grounded facts only:** Prices, stock, discounts, and policies come strictly from MySQL or retrieved KB chunks. `purchasePrice` is never sent to AI or customers.
- **Prompt-injection defence:** Customer inputs are wrapped in untrusted data delimiters and guarded deterministically.
- **Gemini free-tier limits:** Enforced per project (RPM, TPM, RPD); exceeding returns HTTP `429 RESOURCE_EXHAUSTED`. BizAssist includes exponential backoff, a per-business sliding-window AI rate limiter, and manual fallbacks so the app stays usable when quota is reached.
- **Secrets & privacy:** Never commit `.env` files. Pino logs redact auth headers, cookies, API keys, phones, emails, and message text.
