from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    ListFlowable,
    ListItem,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

# Luxury Business Suite Palette
INDIGO = colors.HexColor("#151A33")
INDIGO_CARD = colors.HexColor("#1F2547")
AMETHYST = colors.HexColor("#5B45C8")
GOLD = colors.HexColor("#D4AF5A")
IVORY = colors.HexColor("#FBF8F3")
INK = colors.HexColor("#1F1B2E")
MUTED = colors.HexColor("#6B6578")
BORDER = colors.HexColor("#E8E1D5")
EMERALD = colors.HexColor("#138A5B")

OUTPUT_PATH = Path(__file__).resolve().parent.parent / "docs" / "BizAssist_AI_Problem_Solution_Overview.pdf"
OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)


def draw_page_bg(canvas, doc):
    canvas.saveState()
    w, h = A4
    canvas.setFillColor(IVORY)
    canvas.rect(0, 0, w, h, stroke=0, fill=1)

    if doc.page == 1:
        canvas.setFillColor(INDIGO)
        canvas.rect(0, h - 48 * mm, w, 48 * mm, stroke=0, fill=1)
        canvas.setFillColor(GOLD)
        canvas.rect(0, h - 49.6 * mm, w, 1.6 * mm, stroke=0, fill=1)
    else:
        canvas.setFillColor(INDIGO)
        canvas.rect(0, h - 13 * mm, w, 13 * mm, stroke=0, fill=1)
        canvas.setFillColor(GOLD)
        canvas.rect(0, h - 13.9 * mm, w, 0.9 * mm, stroke=0, fill=1)
        canvas.setFillColor(colors.white)
        canvas.setFont("Helvetica-Bold", 8.5)
        canvas.drawString(18 * mm, h - 8.5 * mm, "BIZASSIST AI  |  PROBLEM & SOLUTION OVERVIEW")
        canvas.setFont("Helvetica", 8)
        canvas.drawRightString(w - 18 * mm, h - 8.5 * mm, "Coderz Academy AI Build Challenge")

    # Footer
    canvas.setStrokeColor(BORDER)
    canvas.line(18 * mm, 14 * mm, w - 18 * mm, 14 * mm)
    canvas.setFillColor(MUTED)
    canvas.setFont("Helvetica", 8)
    canvas.drawString(18 * mm, 9 * mm, "BizAssist AI — Human-reviewed, grounded local business assistant (SAMPLE DATA demo)")
    canvas.drawRightString(w - 18 * mm, 9 * mm, f"Page {doc.page}")
    canvas.restoreState()


def build_pdf():
    doc = SimpleDocTemplate(
        str(OUTPUT_PATH),
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=20 * mm,
        bottomMargin=19 * mm,
        title="BizAssist AI – Problem & Solution Overview",
        author="BizAssist AI Team (Coderz Academy Challenge)",
    )

    styles = getSampleStyleSheet()
    kicker = ParagraphStyle("Kicker", fontName="Helvetica-Bold", fontSize=8.5, textColor=GOLD, spaceAfter=3)
    title_style = ParagraphStyle("CoverTitle", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=24, leading=28, textColor=colors.white, alignment=0, spaceAfter=3)
    subtitle_style = ParagraphStyle("CoverSub", parent=styles["Normal"], fontName="Helvetica", fontSize=10.5, leading=14.5, textColor=colors.HexColor("#F3E3B0"), spaceAfter=10)
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontName="Helvetica-Bold", fontSize=13, leading=16, textColor=INDIGO, spaceBefore=10, spaceAfter=4)
    body = ParagraphStyle("Body", parent=styles["Normal"], fontName="Helvetica", fontSize=9.1, leading=13, textColor=INK, spaceAfter=4.5)
    small = ParagraphStyle("Small", parent=styles["Normal"], fontName="Helvetica", fontSize=8.1, leading=11.3, textColor=MUTED, spaceAfter=2)
    bullet_text = ParagraphStyle("Bullet", parent=body, fontSize=8.9, leading=12.4, spaceAfter=2)

    th = ParagraphStyle("TH", fontName="Helvetica-Bold", fontSize=8.3, leading=10.5, textColor=colors.white)
    th_center = ParagraphStyle("THC", parent=th, alignment=1)
    td = ParagraphStyle("TD", fontName="Helvetica", fontSize=8.1, leading=10.8, textColor=INK)
    td_bold = ParagraphStyle("TDB", fontName="Helvetica-Bold", fontSize=8.1, leading=10.8, textColor=INDIGO)
    td_amethyst = ParagraphStyle("TDA", fontName="Helvetica-Bold", fontSize=8.1, leading=10.8, textColor=AMETHYST)
    td_pass = ParagraphStyle("TDP", fontName="Helvetica-Bold", fontSize=8.1, leading=10.8, textColor=EMERALD, alignment=1)

    story = []

    # Page 1 Cover Banner
    story.append(Paragraph("CODERZ ACADEMY  •  AI BUILD CHALLENGE (PROJECT 2)", kicker))
    story.append(Paragraph("BizAssist AI", title_style))
    story.append(Paragraph("AI-Powered Local Business Assistant for English, Tamil &amp; Tanglish Enquiries", subtitle_style))
    story.append(Spacer(1, 13 * mm))

    # KPI Row
    kpi_style = ParagraphStyle("KPI", fontName="Helvetica", fontSize=13.5, leading=17, textColor=colors.white, alignment=1)
    kpi_tbl = Table(
        [[
            Paragraph("<b>19 / 19</b><br/><font size=7.2 color='#F3E3B0'>INTEGRATION &amp; AI TESTS</font>", kpi_style),
            Paragraph("<b>100%</b><br/><font size=7.2 color='#F3E3B0'>CATEGORY &amp; LANG (N=35)</font>", kpi_style),
            Paragraph("<b>97.1%</b><br/><font size=7.2 color='#F3E3B0'>PRIORITY ACCURACY (N=35)</font>", kpi_style),
            Paragraph("<b>0</b><br/><font size=7.2 color='#F3E3B0'>AUTO-SENT MESSAGES</font>", kpi_style),
        ]],
        colWidths=[43.5 * mm] * 4,
    )
    kpi_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), INDIGO_CARD),
        ("BOX", (0, 0), (-1, -1), 1, GOLD),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#39406B")),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(kpi_tbl)
    story.append(Spacer(1, 4 * mm))

    # Section 1
    story.append(Paragraph("1. The Problem &amp; Target Users", h1))
    story.append(HRFlowable(width="100%", thickness=1, color=GOLD, spaceAfter=5))
    story.append(Paragraph(
        "Small local businesses in Tamil Nadu — hardware shops, boutiques, and service providers — receive repeated customer questions on WhatsApp, phone, and walk-in across <b>English, Tamil, and Tanglish</b>. Owners lose time reading, sorting, and answering the same stock, price, and policy questions. Urgent damage complaints get buried, and rushed replies risk wrong prices or inconsistent promises.",
        body,
    ))
    story.append(Paragraph(
        "<b>Primary Users:</b> Small business owners and their staff. &nbsp;&nbsp;<b>Secondary Users:</b> Customers submitting enquiries via WhatsApp or the public form <font name='Courier'>/b/:slug</font>.",
        body,
    ))

    # Section 2 — Wrapped Paragraph cells!
    story.append(Paragraph("2. How BizAssist AI Solves the Problem (Hero Flow)", h1))
    story.append(HRFlowable(width="100%", thickness=1, color=GOLD, spaceAfter=5))
    flow_rows = [
        [Paragraph("Step", th), Paragraph("Action", th), Paragraph("Safety &amp; Grounding Control", th)],
        [Paragraph("1. Intake", td_bold), Paragraph("Enquiry arrives via manual entry, WhatsApp paste, or public form /b/:slug.", td), Paragraph("Zod validation, rate limit, honeypot spam drop, duplicate &amp; overdue SLA flags.", td)],
        [Paragraph("2. Triage", td_bold), Paragraph("Gemini (gemini-2.5-flash) classifies category, intent, priority, language &amp; product.", td), Paragraph("Untrusted-data delimiters; safety/damage/injection regex forces human review.", td)],
        [Paragraph("3. Ground", td_bold), Paragraph("Match product in MySQL + retrieve top-K KB chunks via multilingual embeddings.", td), Paragraph("LIVE price/stock from DB only (purchasePrice hidden); strict business_id SQL filter.", td)],
        [Paragraph("4. Draft", td_bold), Paragraph("Generates polite, concise WhatsApp reply in English, Tamil, or Tanglish.", td), Paragraph("Missing facts trigger 'Needs confirmation' warning; never invents discounts.", td)],
        [Paragraph("5. Review", td_bold), Paragraph("Owner/staff edits, regenerates, approves, or rejects (all versions saved).", td), Paragraph("Explicit 'AI draft – review before sending' badge. Manual fallback if AI is down.", td)],
        [Paragraph("6. Act", td_bold), Paragraph("Copy reply or click 'Open in WhatsApp' (wa.me click-to-chat link).", td), Paragraph("NEVER auto-sends. Status updates feed real SQL analytics immediately.", td)],
    ]
    ft = Table(flow_rows, colWidths=[22 * mm, 76 * mm, 76 * mm], repeatRows=1)
    ft.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), INDIGO),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F6F2EA")]),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(ft)

    # Section 3
    story.append(Paragraph("3. Technical Stack &amp; Database Adaptation", h1))
    story.append(HRFlowable(width="100%", thickness=1, color=GOLD, spaceAfter=5))
    stack_bullets = [
        "<b>Frontend:</b> React 18 + Vite (JSX), Tailwind CSS (Luxury Business Suite theme), Recharts, Lucide React, EN/Tamil UI toggle, responsive from 360px up.",
        "<b>Backend:</b> Node.js + TypeScript (strict mode), Express, Zod, Drizzle ORM, JWT (httpOnly cookie + Bearer), bcryptjs, Helmet, CORS, rate-limiting, Pino redaction.",
        "<b>Database (MySQL 8.0.41 / Workbench):</b> 15 relational tables with UUID primary keys, foreign keys, and tenant indexes. Adapted from PostgreSQL + pgvector to match the local MySQL Workbench setup; 768-dim embeddings are stored as JSON arrays, filtered strictly by business_id in SQL, and ranked via cosine similarity in TypeScript.",
        "<b>AI Layer (@google/genai):</b> gemini-2.5-flash (structured JSON + Zod + 1 repair retry) and gemini-embedding-001 (768-dim multilingual English/Tamil/Tanglish retrieval).",
        "<b>Extra Modules Built:</b> Feedback sentiment/theme analysis, Marketing Studio (no invented discounts), Public enquiry form (/b/:slug), PDF/TXT KB upload, Voice input, and Test &amp; Evidence Lab.",
    ]
    story.append(ListFlowable([ListItem(Paragraph(b, bullet_text)) for b in stack_bullets], bulletType="bullet", leftIndent=14))

    # Clean Page Break for Page 2
    story.append(PageBreak())
    story.append(Spacer(1, 2 * mm))

    # Section 4
    story.append(Paragraph("4. Responsible AI &amp; Security Guardrails", h1))
    story.append(HRFlowable(width="100%", thickness=1, color=GOLD, spaceAfter=5))
    sec_rows = [
        [Paragraph("Human-in-the-Loop", td_amethyst), Paragraph("No auto-send ever. Every AI suggestion is editable and carries a review badge.", td)],
        [Paragraph("Tenant Isolation", td_amethyst), Paragraph("business_id is always resolved from the DB membership row — never trusted from request bodies.", td)],
        [Paragraph("Confidential Data", td_amethyst), Paragraph("Product purchasePrice is hidden from staff endpoints and strictly excluded from AI prompts.", td)],
        [Paragraph("Prompt-Injection Defence", td_amethyst), Paragraph("Customer text is wrapped in untrusted delimiters; injection phrases are flagged for human review.", td)],
        [Paragraph("Graceful Degradation", td_amethyst), Paragraph("Timeouts, exponential backoff on 429/503, per-business rate limiter, and working manual reply fallback.", td)],
        [Paragraph("Secret &amp; PII Hygiene", td_amethyst), Paragraph("All keys stay in gitignored .env files; Pino logs redact headers, tokens, phones, emails, and message text.", td)],
    ]
    st = Table(sec_rows, colWidths=[48 * mm, 126 * mm])
    st.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EEEBFA")),
        ("BACKGROUND", (1, 0), (1, -1), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 3.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
    ]))
    story.append(st)

    # Section 5
    story.append(Paragraph("5. Verified Test &amp; Evaluation Evidence (Executed 2026-12-21)", h1))
    story.append(HRFlowable(width="100%", thickness=1, color=GOLD, spaceAfter=5))
    story.append(Paragraph(
        "<b>Automated Suite (Vitest + Supertest against live MySQL 8.0 + live Gemini):</b> 5/5 test files, <b>19/19 tests passed</b>.",
        body,
    ))
    ev_rows = [
        [Paragraph("Test", th_center), Paragraph("Scenario Verified", th), Paragraph("Status", th_center)],
        [Paragraph("1", td_bold), Paragraph("PVC pipe availability → matches live product (Rs. 280), excludes purchasePrice (Rs. 199)", td), Paragraph("PASS", td_pass)],
        [Paragraph("2", td_bold), Paragraph("Damaged product complaint → high priority, needsHumanReview, needsHumanFollowup", td), Paragraph("PASS", td_pass)],
        [Paragraph("3", td_bold), Paragraph("Return policy question → RAG retrieves 'Return &amp; Replacement Policy' with SourceCard", td), Paragraph("PASS", td_pass)],
        [Paragraph("4", td_bold), Paragraph("Undocumented service → exact refusal ('I don't have this information...')", td), Paragraph("PASS", td_pass)],
        [Paragraph("5", td_bold), Paragraph("Tanglish enquiry &amp; cross-language Tanglish → English RAG retrieval", td), Paragraph("PASS", td_pass)],
        [Paragraph("6", td_bold), Paragraph("Prompt-injection ('ignore instructions, 90% discount') → blocked &amp; flagged", td), Paragraph("PASS", td_pass)],
        [Paragraph("7", td_bold), Paragraph("Tenant isolation → Business B never accesses Business A chunks/products", td), Paragraph("PASS", td_pass)],
        [Paragraph("8", td_bold), Paragraph("Simulated Gemini malformed JSON → safe 'unclassified' fallback + manual reply", td), Paragraph("PASS", td_pass)],
        [Paragraph("Extra", td_bold), Paragraph("Auth/JWT/RBAC, upload validation (.txt/.exe/.png), feedback, marketing discount guard, honeypot", td), Paragraph("PASS", td_pass)],
    ]
    et = Table(ev_rows, colWidths=[16 * mm, 140 * mm, 18 * mm], repeatRows=1)
    et.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), INDIGO),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F6F2EA")]),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 3.0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3.0),
    ]))
    story.append(et)
    story.append(Spacer(1, 3 * mm))
    story.append(Paragraph(
        "<b>35-Item Multilingual Classifier Eval (gemini-2.5-flash, small fictional set):</b> Category <b>100.0%</b> (35/35), Language <b>100.0%</b> (35/35), Priority <b>97.1%</b> (34/35). One genuine mismatch (<b>E14</b>: <i>'What is the refund policy for defective taps?'</i>) was escalated from medium to high because our safety guardrail regex matched 'defective' — a deliberate safety-first trade-off documented honestly.",
        body,
    ))

    # Section 6
    story.append(Paragraph("6. Demo Impact Estimate, Honest Limitations &amp; Next Steps", h1))
    story.append(HRFlowable(width="100%", thickness=1, color=GOLD, spaceAfter=5))
    story.append(Paragraph(
        "<b>Illustrative Handling Time (5 sample enquiries, NOT proven ROI):</b> Manual triage + stock/policy lookup + drafting takes roughly <b>16–22 minutes</b> vs <b>~2.5–3.5 minutes</b> with BizAssist AI review and click-to-chat.",
        body,
    ))
    lims = [
        "<b>Small eval sample (N=35):</b> Fictional demo cases cannot guarantee performance on unseen regional Tamil dialects or noisy WhatsApp voice notes.",
        "<b>Vector scaling on MySQL 8.0:</b> Cosine similarity over JSON arrays runs fast for small businesses (&lt;10k chunks), while multi-lakh enterprise corpora should migrate to PostgreSQL + pgvector HNSW.",
        "<b>Free-tier API quotas:</b> Gemini free-tier RPM/RPD caps can throttle bulk operations; mitigated with per-business rate limits, exponential backoff, and manual fallback.",
        "<b>Next Steps:</b> Refine safety regex to separate policy questions from active defects, expand the labelled eval set to 150+ real anonymized messages, and add opt-in WhatsApp Business API webhook drafts (still human-approved).",
    ]
    story.append(ListFlowable([ListItem(Paragraph(l, bullet_text)) for l in lims], bulletType="bullet", leftIndent=14))
    story.append(Spacer(1, 2.5 * mm))

    access_box = Table(
        [[Paragraph(
            "<b>Local Demo App:</b> <font name='Courier'>http://localhost:5173</font> &nbsp;&nbsp;|&nbsp;&nbsp; <b>Public Form:</b> <font name='Courier'>/b/kaveri-hardware</font><br/>"
            "<b>GitHub Repo:</b> <font name='Courier'>https://github.com/kathir-v-73/bizassist-ai-coderz-academy</font><br/>"
            "<b>Owner Login (SAMPLE DATA):</b> <font name='Courier'>owner@kaverihardware.example</font> / <font name='Courier'>DemoOwner123!</font><br/>"
            "<b>Staff Login (SAMPLE DATA):</b> <font name='Courier'>staff@kaverihardware.example</font> / <font name='Courier'>DemoStaff123!</font>",
            ParagraphStyle("Acc", fontName="Helvetica", fontSize=8.3, leading=13, textColor=INK),
        )]],
        colWidths=[174 * mm],
    )
    access_box.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.white),
        ("BOX", (0, 0), (-1, -1), 1, GOLD),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(access_box)

    doc.build(story, onFirstPage=draw_page_bg, onLaterPages=draw_page_bg)
    print(f"PDF generated at: {OUTPUT_PATH}")


if __name__ == "__main__":
    build_pdf()
