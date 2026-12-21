from pathlib import Path
from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    Image,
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

ROOT = Path(__file__).resolve().parent.parent
IMG_DIR = ROOT / "picture of this project"
OUTPUT_PATH = ROOT / "docs" / "BizAssist_AI_Full_Explanation_With_Screenshots.pdf"
OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

PAGES_META = [
    (
        "01_login.png",
        "1. Login Workspace",
        "/login",
        "Clean Luxury Business Suite sign-in featuring Responsible AI guarantee and one-click fictional Demo Owner / Demo Staff fills. Passwords are bcrypt-hashed and JWTs are issued via httpOnly cookies.",
    ),
    (
        "02_register.png",
        "2. Business Onboarding",
        "/register",
        "Creates a new Owner account, business profile, and tenant membership inside a single MySQL transaction. Direct WhatsApp number is optional and left blank in public demos.",
    ),
    (
        "03_overview.png",
        "3. Executive Overview Dashboard",
        "/overview",
        "Welcome banner, live SQL KPI cards (Total Enquiries, New, High Priority, AI Acceptance Rate), recent enquiries, low-stock alerts, SAMPLE DATA badge, and the 'How AI is used here' panel.",
    ),
    (
        "04_enquiries.png",
        "4. Enquiries Inbox",
        "/enquiries",
        "Unified inbox for English, Tamil, and Tanglish messages from manual entry, WhatsApp paste, and public form. Includes overdue SLA alerts, duplicate warnings, filters, and bulk status updates.",
    ),
    (
        "05_enquiry_workbench_drawer.png",
        "5. Hero Flow: AI Classification & Grounded Reply Drawer",
        "/enquiries (Workbench)",
        "Live Gemini classification detects Tanglish (95% confidence). Notice the honest grounding safety in action: because the matcher returned 'Ashirvad CPVC Pipe 3/4 inch (3m)' instead of a 1-inch PVC pipe, the AI refused to guess the price, raised 'Needs confirmation: 1 inch PVC pipe stock and price', and drafted a polite Tanglish reply asking the customer to confirm brand.",
    ),
    (
        "06_ai_assistant_rag.png",
        "6. Ask Your Business (Multilingual RAG Chat)",
        "/ai-assistant",
        "Cross-language retrieval: a Tanglish delivery query retrieves the English policy with a cited SourceCard, while an undocumented helicopter delivery query returns the exact safe refusal phrase.",
    ),
    (
        "07_knowledge_base.png",
        "7. RAG Knowledge Base & PDF/TXT Upload",
        "/knowledge",
        "Manage policies, FAQs, product info, and uploaded PDF/TXT documents (max 5 MB, MIME + extension validated). Content is chunked and embedded into 768-dim multilingual vectors scoped by business_id.",
    ),
    (
        "08_products.png",
        "8. Live Verified Products Catalog",
        "/products",
        "Server-side search, filter, sort, pagination, and validated image uploads. Live selling price and stock are injected directly into AI prompts; purchasePrice is owner-only and never sent to AI or customers.",
    ),
    (
        "09_feedback.png",
        "9. Customer Feedback Analysis",
        "/feedback",
        "Supports single entry and bulk paste. AI extracts sentiment and themes, surfacing recurring issues (e.g., late delivery, damaged packaging) with live Recharts visualizations and action suggestions.",
    ),
    (
        "10_marketing_studio.png",
        "10. Marketing Studio (Verified Discount Guard)",
        "/marketing",
        "Generates WhatsApp promos, social captions, and descriptions grounded in live catalog prices. Blank verifiedDiscount enforces zero invented discounts or percentages. Drafts are never auto-published.",
    ),
    (
        "11_analytics.png",
        "11. SQL Analytics Dashboard",
        "/analytics",
        "100% live MySQL aggregates with date-range filters: enquiries by category, daily trend, AI reply acceptance breakdown, languages, sentiment summary, and average time to first approved reply.",
    ),
    (
        "12_test_evidence.png",
        "12. Test & Evidence Lab",
        "/test-evidence",
        "Displays persisted 35-item multilingual evaluation results (100% category, 100% language, 97.1% priority), per-language breakdown, honest limitations notice, and live 'Run Evaluation' trigger.",
    ),
    (
        "13_business_settings.png",
        "13. Business Settings & Role Management",
        "/settings",
        "Owner-only profile, policies, overdue SLA, public form slug, and team member CRUD (Staff is read-only). Zero direct phone or WhatsApp numbers stored in SAMPLE DATA mode.",
    ),
    (
        "14_public_enquiry_form.png",
        "14. Public Customer Enquiry Form",
        "/b/kaveri-hardware",
        "Branded customer-facing submission page exposing only safe public shop info. Protected with Zod validation, rate limiting, and a hidden honeypot anti-spam field.",
    ),
]


def draw_page_bg(canvas, doc):
    canvas.saveState()
    w, h = A4
    canvas.setFillColor(IVORY)
    canvas.rect(0, 0, w, h, stroke=0, fill=1)

    if doc.page == 1:
        canvas.setFillColor(INDIGO)
        canvas.rect(0, h - 46 * mm, w, 46 * mm, stroke=0, fill=1)
        canvas.setFillColor(GOLD)
        canvas.rect(0, h - 47.6 * mm, w, 1.6 * mm, stroke=0, fill=1)
    else:
        canvas.setFillColor(INDIGO)
        canvas.rect(0, h - 12 * mm, w, 12 * mm, stroke=0, fill=1)
        canvas.setFillColor(GOLD)
        canvas.rect(0, h - 12.9 * mm, w, 0.9 * mm, stroke=0, fill=1)
        canvas.setFillColor(colors.white)
        canvas.setFont("Helvetica-Bold", 8.2)
        canvas.drawString(16 * mm, h - 8 * mm, "BIZASSIST AI  |  COMPLETE VISUAL WALKTHROUGH & SUBMISSION GUIDE")
        canvas.setFont("Helvetica", 7.8)
        canvas.drawRightString(w - 16 * mm, h - 8 * mm, "Coderz Academy AI Build Challenge")

    canvas.setStrokeColor(BORDER)
    canvas.line(16 * mm, 13 * mm, w - 16 * mm, 13 * mm)
    canvas.setFillColor(MUTED)
    canvas.setFont("Helvetica", 7.8)
    canvas.drawString(16 * mm, 8.5 * mm, "BizAssist AI — Fictional SAMPLE DATA demo (No API keys, passwords, or real WhatsApp numbers)")
    canvas.drawRightString(w - 16 * mm, 8.5 * mm, f"Page {doc.page}")
    canvas.restoreState()


def fit_image(path: Path, max_w: float, max_h: float) -> Image:
    with PILImage.open(path) as im:
        iw, ih = im.size
    ratio = min(max_w / iw, max_h / ih)
    return Image(str(path), width=iw * ratio, height=ih * ratio)


def build_pdf():
    doc = SimpleDocTemplate(
        str(OUTPUT_PATH),
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=18 * mm,
        bottomMargin=17 * mm,
        title="BizAssist AI – Full Explanation With All Screenshots",
        author="BizAssist AI (Coderz Academy AI Build Challenge)",
    )

    styles = getSampleStyleSheet()
    kicker = ParagraphStyle("Kicker", fontName="Helvetica-Bold", fontSize=8.2, textColor=GOLD, spaceAfter=3)
    title_style = ParagraphStyle("CoverTitle", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=23, leading=26, textColor=colors.white, alignment=0, spaceAfter=3)
    subtitle_style = ParagraphStyle("CoverSub", parent=styles["Normal"], fontName="Helvetica", fontSize=10.2, leading=13.5, textColor=colors.HexColor("#F3E3B0"), spaceAfter=10)
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontName="Helvetica-Bold", fontSize=12.5, leading=15, textColor=INDIGO, spaceBefore=8, spaceAfter=3)
    h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=10.2, leading=13, textColor=INDIGO, spaceBefore=3, spaceAfter=2)
    body = ParagraphStyle("Body", parent=styles["Normal"], fontName="Helvetica", fontSize=8.6, leading=12.2, textColor=INK, spaceAfter=3.5)
    bullet_text = ParagraphStyle("Bullet", parent=body, fontSize=8.4, leading=11.8, spaceAfter=1.8)
    th = ParagraphStyle("TH", fontName="Helvetica-Bold", fontSize=8.0, leading=10.2, textColor=colors.white)
    td = ParagraphStyle("TD", fontName="Helvetica", fontSize=7.8, leading=10.4, textColor=INK)
    td_bold = ParagraphStyle("TDB", fontName="Helvetica-Bold", fontSize=7.8, leading=10.4, textColor=INDIGO)
    td_am = ParagraphStyle("TDA", fontName="Helvetica-Bold", fontSize=7.8, leading=10.4, textColor=AMETHYST)
    td_pass = ParagraphStyle("TDP", fontName="Helvetica-Bold", fontSize=7.8, leading=10.4, textColor=EMERALD, alignment=1)
    cap_style = ParagraphStyle("Cap", fontName="Helvetica", fontSize=8.0, leading=11.0, textColor=MUTED, spaceAfter=2)

    story = []

    # ==================== PAGE 1: COVER + EXACT CHALLENGE POST NARRATIVE ====================
    story.append(Paragraph("CODERZ ACADEMY  •  AI BUILD CHALLENGE (PROJECT 2)  •  COMPLETE DOSSIER", kicker))
    story.append(Paragraph("BizAssist AI", title_style))
    story.append(Paragraph("Multilingual Local Business Assistant (English, Tamil &amp; Tanglish) — Full Screenshot Walkthrough", subtitle_style))
    story.append(Spacer(1, 11 * mm))

    kpi_style = ParagraphStyle("KPI", fontName="Helvetica", fontSize=13, leading=16, textColor=colors.white, alignment=1)
    kpi_tbl = Table(
        [[
            Paragraph("<b>19 / 19</b><br/><font size=6.8 color='#F3E3B0'>LIVE TESTS PASSED</font>", kpi_style),
            Paragraph("<b>100%</b><br/><font size=6.8 color='#F3E3B0'>CAT &amp; LANG (N=35)</font>", kpi_style),
            Paragraph("<b>97.1%</b><br/><font size=6.8 color='#F3E3B0'>PRIORITY ACC (N=35)</font>", kpi_style),
            Paragraph("<b>14 Pages</b><br/><font size=6.8 color='#F3E3B0'>REAL SCREENSHOTS</font>", kpi_style),
        ]],
        colWidths=[44.5 * mm] * 4,
    )
    kpi_tbl.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), INDIGO_CARD),
        ("BOX", (0, 0), (-1, -1), 1, GOLD),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#39406B")),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(kpi_tbl)
    story.append(Spacer(1, 3 * mm))

    sections = [
        ("Project Title", "BizAssist AI – AI-Powered Local Business Assistant for Local Businesses (English, Tamil &amp; Tanglish)"),
        ("Problem Identified", "Small local businesses in Tamil Nadu (hardware shops, boutiques, and service providers) receive repeated customer questions every day across WhatsApp, phone, and walk-ins in English, Tamil, and Tanglish. Owners lose time reading, sorting, and answering the same price, stock, and policy questions, urgent damage complaints get buried, and rushed replies risk giving wrong or inconsistent information."),
        ("My AI-Powered Solution", "BizAssist AI is a working multi-tenant AI business assistant prototype designed for small shop owners and their staff. When a customer enquiry arrives (manual entry, WhatsApp paste, or public form /b/:slug), the app triages it, pulls live verified stock and selling prices directly from MySQL, retrieves shop policies via multilingual RAG, and drafts a polite WhatsApp-ready reply for mandatory human review. Nothing is ever auto-sent."),
        ("How AI Is Used (Tools &amp; Technologies)", "<b>Google Gemini (gemini-2.5-flash)</b> via @google/genai handles structured JSON classification, grounded reply drafting, feedback sentiment/theme extraction, and verified marketing drafts (validated with Zod + 1 repair retry). <b>gemini-embedding-001</b> (768 dimensions) powers cross-language RAG so Tanglish and Tamil queries retrieve English shop policies with cited SourceCards. Stack: React 18 (Vite, Tailwind CSS), Node.js + TypeScript (strict), Express, Drizzle ORM, and MySQL 8.0.41 (adapted from PostgreSQL/pgvector to match MySQL Workbench, using strict SQL business_id filtering + cosine similarity)."),
        ("Key Features", "1) Enquiry Workbench with multilingual triage, duplicate detection, overdue SLA alerts, bulk status updates, reply approval history, Copy, and numberless WhatsApp click-to-chat (wa.me/?text=...).  2) Live Verified Products Catalog (purchasePrice owner-only, never sent to AI) &amp; RAG Knowledge Base with PDF/TXT upload.  3) Feedback Analysis, Marketing Studio (strict blank-discount guardrail), and live SQL Analytics.  4) Public Enquiry Form (/b/:slug) with rate limiting &amp; honeypot anti-spam, plus an in-app Test &amp; Evidence Lab."),
        ("Outcome, Testing &amp; Honest Limitations", "All 19/19 Vitest + Supertest integration tests passed against live MySQL 8.0 and live Gemini (covering live stock grounding, damage escalation, return-policy RAG, undocumented-service refusal, Tanglish cross-language RAG, prompt-injection defence, cross-tenant isolation, and malformed-JSON fallback). On a small fictional 35-item evaluation set, category &amp; language accuracy hit 100.0% and priority accuracy hit 97.1% (1 honest mismatch: E14 escalated a policy question mentioning 'defective' to high priority due to our conservative safety regex). Illustrative handling time for 5 sample enquiries drops from ~16–22 min manually to ~2.5–3.5 min with human review (small demo estimate, NOT proven business ROI). Prototype limits: small eval sample (N=35), MySQL JSON-vector scan vs native pgvector HNSW at enterprise scale, and free-tier Gemini RPM/RPD caps."),
    ]

    for heading, text in sections:
        story.append(Paragraph(heading, h1))
        story.append(HRFlowable(width="100%", thickness=0.8, color=GOLD, spaceAfter=3))
        story.append(Paragraph(text, body))

    # ==================== PAGE 2: SUBMISSION RUBRIC, RESPONSIBLE AI & CHECKLIST ====================
    story.append(PageBreak())
    story.append(Spacer(1, 2 * mm))

    story.append(Paragraph("Mandatory LinkedIn Submission &amp; Trainer Tag", h1))
    story.append(HRFlowable(width="100%", thickness=0.8, color=GOLD, spaceAfter=4))
    tag_box = Table(
        [[Paragraph(
            "<b>Official Submission Method:</b> Publish your post on your own LinkedIn profile (no Google Form required) and keep it visible until shortlisting completes.<br/>"
            "<b>Tag This Profile:</b> <b>Govindarajan J</b> — Founder &amp; Lead Trainer, Coderz Academy — <font name='Courier' color='#5B45C8'>https://www.linkedin.com/in/govindarajan-j/</font><br/>"
            "<b>Required Hashtags:</b> <font color='#5B45C8'>#AIBuildChallenge #ArtificialIntelligence #GenerativeAI #StudentInnovation #CoderzAcademy</font><br/>"
            "<b>GitHub Repository:</b> <font name='Courier'>https://github.com/kathir-v-73/bizassist-ai-coderz-academy</font>",
            ParagraphStyle("TB", fontName="Helvetica", fontSize=8.3, leading=12.4, textColor=INK),
        )]],
        colWidths=[178 * mm],
    )
    tag_box.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.white),
        ("BOX", (0, 0), (-1, -1), 1, GOLD),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(tag_box)

    story.append(Paragraph("Shortlisting Evaluation Rubric Alignment (100 Points)", h1))
    story.append(HRFlowable(width="100%", thickness=0.8, color=GOLD, spaceAfter=4))
    rubric_rows = [
        [Paragraph("Evaluation Area", th), Paragraph("Weight", th), Paragraph("How BizAssist AI Meets Reviewer Criteria", th)],
        [Paragraph("Problem clarity &amp; relevance", td_bold), Paragraph("20 pts", td_am), Paragraph("Specific Tamil Nadu SMB pain point (English/Tamil/Tanglish WhatsApp enquiries, buried complaints, inconsistent replies) for owners &amp; staff.", td)],
        [Paragraph("Creativity &amp; originality", td_bold), Paragraph("20 pts", td_am), Paragraph("Dual grounding (live SQL stock/price + multilingual RAG), purchasePrice shield, prompt-injection defence, numberless WhatsApp share, Test &amp; Evidence Lab.", td)],
        [Paragraph("AI use &amp; solution quality", td_bold), Paragraph("20 pts", td_am), Paragraph("Structured JSON (gemini-2.5-flash + Zod + repair retry), 768-dim multilingual embeddings, exact refusal when info is missing, no auto-send, manual fallbacks.", td)],
        [Paragraph("Working prototype &amp; testing", td_bold), Paragraph("20 pts", td_am), Paragraph("14 functional pages, 19/19 live integration &amp; AI tests passing, 35-item eval run stored in MySQL, and 14 crisp application screenshots.", td)],
        [Paragraph("Impact, communication &amp; learning", td_bold), Paragraph("20 pts", td_am), Paragraph("Honest N=35 eval caveats, documented E14 guardrail trade-off, MySQL adaptation transparency, clear PDF/README/demo script, and next steps.", td)],
    ]
    rt = Table(rubric_rows, colWidths=[44 * mm, 16 * mm, 118 * mm])
    rt.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), INDIGO),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F6F2EA")]),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(rt)

    story.append(Paragraph("Responsible AI, Security &amp; Privacy Audit (Section 7)", h1))
    story.append(HRFlowable(width="100%", thickness=0.8, color=GOLD, spaceAfter=4))
    resp_bullets = [
        "<b>Zero real personal data or phone numbers:</b> All seeded enquiries use fictional names and non-dialable labels ('Sample Customer #01'–'#14'); business phone &amp; WhatsApp fields are empty; demo WhatsApp button opens the numberless share sheet (<font name='Courier'>wa.me/?text=...</font>).",
        "<b>Zero secrets committed to GitHub:</b> Verified <font name='Courier'>.env</font> files are gitignored; zero API keys and zero MySQL passwords appear in source files, docs, screenshots, or Git history.",
        "<b>Human-in-the-loop:</b> AI classifications/priorities are labelled <i>'AI suggestion — editable'</i>; AI replies carry <i>'AI draft – review before sending'</i>; nothing is ever auto-sent.",
        "<b>Safe fallback &amp; honesty:</b> App remains usable manually if Gemini is down or rate-limited. Evaluation reports genuine mismatches and notes small sample size (N=35).",
    ]
    story.append(ListFlowable([ListItem(Paragraph(b, bullet_text)) for b in resp_bullets], bulletType="bullet", leftIndent=14))

    story.append(Paragraph("Final Student Checklist (Section 8)", h1))
    story.append(HRFlowable(width="100%", thickness=0.8, color=GOLD, spaceAfter=4))
    chk_rows = [
        [Paragraph("Status", th), Paragraph("Checklist Item", th)],
        [Paragraph("DONE", td_pass), Paragraph("Selected ONE approved project title: BizAssist AI – AI-Powered Local Business Assistant.", td)],
        [Paragraph("DONE", td_pass), Paragraph("Identified a specific problem, target user, and explained why the problem matters.", td)],
        [Paragraph("DONE", td_pass), Paragraph("Built a working AI-powered prototype and documented where/why AI is used.", td)],
        [Paragraph("DONE", td_pass), Paragraph("Tested with 19 automated live tests + 35-item multilingual evaluation set.", td)],
        [Paragraph("DONE", td_pass), Paragraph("Prepared 14 screenshots ('picture of this project/'), PDF walkthrough, and public GitHub repo.", td)],
        [Paragraph("DONE", td_pass), Paragraph("Explained honest outcome, limitations (E14, N=35, MySQL vectors), and future improvements.", td)],
        [Paragraph("YOUR TURN", td_am), Paragraph("Publish the post from docs/LINKEDIN_POST.md on LinkedIn, attach 2–5 screenshots, tag Govindarajan J (https://www.linkedin.com/in/govindarajan-j/), and keep visible until shortlisting.", td)],
    ]
    ct = Table(chk_rows, colWidths=[22 * mm, 156 * mm])
    ct.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), INDIGO),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F6F2EA")]),
        ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(ct)

    # ==================== PAGES 3–9: ALL 14 SCREENSHOTS (2 PER PAGE) ====================
    for i in range(0, len(PAGES_META), 2):
        story.append(PageBreak())
        story.append(Spacer(1, 2 * mm))
        pair = PAGES_META[i : i + 2]
        for filename, title, route, caption in pair:
            img_path = IMG_DIR / filename
            if not img_path.exists():
                raise FileNotFoundError(f"Missing screenshot: {img_path}")

            header_tbl = Table(
                [[
                    Paragraph(f"<b>{title}</b>", h2),
                    Paragraph(f"<font name='Courier' size='7.5' color='#5B45C8'>{route}</font>", ParagraphStyle("rt", alignment=2)),
                ]],
                colWidths=[132 * mm, 46 * mm],
            )
            header_tbl.setStyle(TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ]))
            story.append(header_tbl)
            story.append(Paragraph(caption, cap_style))

            img = fit_image(img_path, max_w=176 * mm, max_h=103 * mm)
            frame = Table([[img]], colWidths=[178 * mm])
            frame.setStyle(TableStyle([
                ("BOX", (0, 0), (-1, -1), 0.8, BORDER),
                ("BACKGROUND", (0, 0), (-1, -1), colors.white),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
                ("LEFTPADDING", (0, 0), (-1, -1), 2),
                ("RIGHTPADDING", (0, 0), (-1, -1), 2),
            ]))
            story.append(frame)
            story.append(Spacer(1, 5.5 * mm))

    doc.build(story, onFirstPage=draw_page_bg, onLaterPages=draw_page_bg)
    print(f"Full screenshot PDF generated at: {OUTPUT_PATH}")


if __name__ == "__main__":
    build_pdf()
