# LinkedIn Submission Kit & Official Challenge Checklist — BizAssist AI

> **Official Submission Method (Mandatory):** Publish this post on your own LinkedIn profile and tag **Govindarajan J (Govindarajan Janarthanan)**. No Google Form is required. Keep the post visible until shortlisting is completed.

## Trainer Profile to Tag
- **Name:** Govindarajan J (`Govindarajan Janarthanan`)
- **Role:** Founder & Lead Trainer - Coderz Academy
- **Profile URL:** https://www.linkedin.com/in/govindarajan-j/
- **How to tag:** Open the profile above, then inside your LinkedIn post type `@Govindarajan` and pick the exact profile from LinkedIn's dropdown suggestions so the tag becomes clickable.

> **Privacy & Safety Reminder:** Do **NOT** upload API keys, MySQL passwords, `.env` files, personal emails, or anyone's real phone/WhatsApp number. All demo screenshots in `picture of this project/` use fictional `SAMPLE DATA` and non-dialable contact references (`Sample Customer #01`–`#14`).

---

## Ready-to-Copy LinkedIn Post (Exact Challenge Structure)

```text
Project Title: BizAssist AI – Multilingual Local Business Assistant (English, Tamil & Tanglish)

Problem Identified:
Small local businesses in Tamil Nadu (hardware shops, boutiques, and service providers) receive repeated customer questions every day across WhatsApp, phone, and walk-ins in English, Tamil, and Tanglish. Owners lose time reading, sorting, and answering the same price, stock, and policy questions, urgent damage complaints get buried, and rushed replies risk giving wrong or inconsistent information.

My AI-Powered Solution:
I built BizAssist AI, a working multi-tenant AI business assistant prototype designed to support local shop owners and staff. When a customer enquiry arrives (manual entry, WhatsApp paste, or public form /b/:slug), the app triages it, pulls live verified stock and selling prices directly from MySQL, retrieves shop policies using multilingual RAG, and drafts a polite WhatsApp-ready reply for human review. Nothing is ever auto-sent.

How AI Is Used:
- Google Gemini (gemini-2.5-flash) via the official @google/genai SDK handles structured JSON enquiry classification, grounded reply drafting, feedback sentiment/theme extraction, and verified marketing draft creation (validated with Zod + 1 repair retry).
- gemini-embedding-001 (768 dimensions) powers cross-language RAG so Tanglish and Tamil questions retrieve English shop policies with cited source cards.
- Built with React 18 (Vite, Tailwind CSS), Node.js + TypeScript (strict), Express, Drizzle ORM, and MySQL 8.0.41 (adapted from PostgreSQL/pgvector to match my local MySQL Workbench setup, using SQL business_id filtering + cosine similarity).
- Safety guardrails wrap customer input in untrusted-data delimiters, hide confidential purchase prices from staff and AI prompts, flag complaints/damage/prompt-injection attempts for human review, and fall back safely to manual replies if AI is unavailable or rate-limited.

Key Features:
1. Enquiry Workbench with multilingual triage, duplicate detection, overdue alerts, bulk status updates, reply approval history, Copy, and numberless WhatsApp click-to-chat (wa.me/?text=...).
2. Live Verified Products Catalog (role-based visibility keeping purchasePrice owner-only) and RAG Knowledge Base supporting policies, FAQs, and PDF/TXT uploads.
3. Feedback Analysis (sentiment & recurring complaint themes), Marketing Studio (strict blank-discount guardrail), and live SQL Analytics dashboard.
4. Public Customer Enquiry Form (/b/:slug) with rate limiting & honeypot spam protection, plus an in-app Test & Evidence Lab.

Demo / Screenshots:
GitHub Repository: https://github.com/kathir-v-73/bizassist-ai-coderz-academy
Attach 2–5 screenshots from the "picture of this project/" folder (recommended: 03_overview.png, 05_enquiry_workbench_drawer.png, 06_ai_assistant_rag.png, 11_analytics.png, 12_test_evidence.png).

Outcome and Learning:
- Automated Vitest + Supertest suite: 19/19 tests passed against live MySQL 8.0 and live Gemini (covering live stock grounding, damage escalation, return-policy RAG, undocumented-service refusal, Tanglish cross-language RAG, prompt-injection defence, cross-tenant isolation, and malformed-JSON fallback).
- Small 35-item fictional evaluation set (English/Tamil/Tanglish): 100.0% category, 100.0% language, and 97.1% priority accuracy. One honest mismatch (E14: "What is the refund policy for defective taps?") was escalated from medium to high because my safety guardrail regex matched "defective".
- Honest limitations: this is still a prototype tested on a small fictional sample (N=35, not proof of general production accuracy). MySQL JSON-vector search works smoothly for small shop catalogs, while large enterprise corpora should migrate to native PostgreSQL + pgvector HNSW. Next improvements: refine the safety regex to separate policy questions from active defects, expand evaluation to 150+ anonymized real enquiries, and add opt-in human-approved WhatsApp Business API drafts.

Built as part of the AI Build Challenge at Coderz Academy.
Trainer: @Govindarajan Janarthanan (https://www.linkedin.com/in/govindarajan-j/)

#AIBuildChallenge #ArtificialIntelligence #GenerativeAI #StudentInnovation #CoderzAcademy
```

---

## 6. Evaluation Criteria Alignment (100 Points Total)

| Evaluation Area | Weight | How BizAssist AI Demonstrates It |
|---|---|---|
| **Problem clarity and relevance** | 20 pts | Clear Tamil Nadu SMB problem (WhatsApp enquiries in English/Tamil/Tanglish, buried urgent complaints, inconsistent replies) for shop owners & staff. |
| **Creativity and originality** | 20 pts | Dual grounding (live SQL stock/price + multilingual RAG policies), `purchasePrice` confidentiality shield, prompt-injection defence, and in-app Test & Evidence Lab. |
| **AI use and solution quality** | 20 pts | Structured JSON (`gemini-2.5-flash` + Zod + repair retry), `gemini-embedding-001` (768-dim), exact refusal on missing data, no auto-send, manual fallbacks. |
| **Working prototype and testing** | 20 pts | Full-stack running app across 14 pages, 19/19 live integration/AI tests passing, 35-item eval run persisted in MySQL, and 14 real screenshots. |
| **Impact, communication and learning** | 20 pts | Honest small-demo time estimate, documented `[E14]` safety-vs-precision mismatch, clear MySQL adaptation note, PDF overview, and next steps. |

---

## 7. Responsible AI Rules Verification
- Built and documented transparently with clear architectural decisions and Mermaid diagrams (`docs/ARCHITECTURE.md`).
- Fictional, clearly labelled **`SAMPLE DATA`** only (*Kaveri Hardware & Plumbing Supplies*); zero personal/real customer info.
- Human review required before any reply reaches a customer; no auto-send anywhere.
- AI classifications and priority scores are explicitly labelled **"AI suggestion — editable"**.
- Zero API keys, zero MySQL passwords, zero `.env` files, and zero direct phone/WhatsApp numbers in GitHub or screenshots.

---

## 8. Final Student Checklist
- [x] I selected ONE approved project title (**BizAssist AI – AI-Powered Local Business Assistant**).
- [x] I identified a specific problem and target user.
- [x] I explained why the problem matters.
- [x] I built a working AI-powered prototype.
- [x] I can explain where and why AI is used.
- [x] I tested the project with at least three examples (19 automated tests + 35-item eval set).
- [x] I prepared screenshots (`picture of this project/`), PDF overview (`docs/BizAssist_AI_Full_Explanation_With_Screenshots.pdf`), and GitHub link.
- [x] I explained the outcome, limitations, and future improvements.
- [ ] **You publish** the post on your LinkedIn profile.
- [ ] **You tag** Govindarajan Janarthanan using https://www.linkedin.com/in/govindarajan-j/.
- [ ] **You keep** the post publicly visible until shortlisting is completed.
