"""Generate the WebLedger research + Bizotic SaaS roadmap as a Word document."""

from docx import Document
from docx.shared import Pt, RGBColor, Cm, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement


# ---------- helpers ----------

def set_cell_bg(cell, color_hex):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), color_hex)
    tc_pr.append(shd)


def set_cell_borders(cell, color="888888", sz="6"):
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_borders = OxmlElement('w:tcBorders')
    for edge in ('top', 'left', 'bottom', 'right'):
        b = OxmlElement(f'w:{edge}')
        b.set(qn('w:val'), 'single')
        b.set(qn('w:sz'), sz)
        b.set(qn('w:color'), color)
        tc_borders.append(b)
    tc_pr.append(tc_borders)


def add_heading(doc, text, level=1):
    h = doc.add_heading(text, level=level)
    for run in h.runs:
        run.font.color.rgb = RGBColor(0x14, 0x3D, 0x73)
    return h


def add_para(doc, text, bold=False, italic=False, size=11, color=None, align=None):
    p = doc.add_paragraph()
    if align is not None:
        p.alignment = align
    run = p.add_run(text)
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    if color is not None:
        run.font.color.rgb = color
    return p


def add_bullet(doc, text, level=0):
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.left_indent = Cm(0.5 + level * 0.6)
    run = p.add_run(text)
    run.font.size = Pt(11)
    return p


def add_bullet_rich(doc, segments, level=0):
    """segments: list of (text, bold) tuples."""
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.left_indent = Cm(0.5 + level * 0.6)
    for text, bold in segments:
        r = p.add_run(text)
        r.font.size = Pt(11)
        r.bold = bold
    return p


def add_table(doc, header, rows, header_bg="14406B", header_fg="FFFFFF",
              col_widths=None, first_col_bold=False):
    table = doc.add_table(rows=1 + len(rows), cols=len(header))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    # header
    for i, txt in enumerate(header):
        cell = table.rows[0].cells[i]
        cell.text = ""
        p = cell.paragraphs[0]
        run = p.add_run(txt)
        run.bold = True
        run.font.color.rgb = RGBColor.from_string(header_fg)
        run.font.size = Pt(10)
        set_cell_bg(cell, header_bg)
        set_cell_borders(cell, color="14406B", sz="8")
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    # body
    for r_idx, row in enumerate(rows, start=1):
        zebra = "F4F7FB" if r_idx % 2 == 1 else "FFFFFF"
        for c_idx, val in enumerate(row):
            cell = table.rows[r_idx].cells[c_idx]
            cell.text = ""
            p = cell.paragraphs[0]
            run = p.add_run(str(val))
            run.font.size = Pt(10)
            if first_col_bold and c_idx == 0:
                run.bold = True
            set_cell_bg(cell, zebra)
            set_cell_borders(cell)
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    if col_widths:
        for row in table.rows:
            for i, w in enumerate(col_widths):
                row.cells[i].width = Cm(w)
    return table


def add_callout(doc, title, body, bg="FFF4E5", border="E08800"):
    table = doc.add_table(rows=1, cols=1)
    cell = table.rows[0].cells[0]
    cell.text = ""
    set_cell_bg(cell, bg)
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_borders = OxmlElement('w:tcBorders')
    for edge in ('top', 'left', 'bottom', 'right'):
        b = OxmlElement(f'w:{edge}')
        b.set(qn('w:val'), 'single')
        b.set(qn('w:sz'), '12')
        b.set(qn('w:color'), border)
        tc_borders.append(b)
    tc_pr.append(tc_borders)
    p1 = cell.paragraphs[0]
    r1 = p1.add_run(title)
    r1.bold = True
    r1.font.size = Pt(11)
    r1.font.color.rgb = RGBColor.from_string(border)
    p2 = cell.add_paragraph()
    r2 = p2.add_run(body)
    r2.font.size = Pt(11)
    return table


# ---------- build document ----------

doc = Document()

# default font
style = doc.styles['Normal']
style.font.name = 'Calibri'
style.font.size = Pt(11)

# page margins
for section in doc.sections:
    section.top_margin = Cm(1.8)
    section.bottom_margin = Cm(1.8)
    section.left_margin = Cm(2.0)
    section.right_margin = Cm(2.0)

# ---- title page ----
title_p = doc.add_paragraph()
title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = title_p.add_run("WebLedger Deep Research")
r.font.size = Pt(28)
r.bold = True
r.font.color.rgb = RGBColor(0x14, 0x3D, 0x73)

sub_p = doc.add_paragraph()
sub_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = sub_p.add_run("and Roadmap to Sell Bizotic One CRM as a SaaS Product")
r.font.size = Pt(16)
r.italic = True
r.font.color.rgb = RGBColor(0x4A, 0x6A, 0x8C)

doc.add_paragraph()

meta_p = doc.add_paragraph()
meta_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = meta_p.add_run("Prepared for: rahul@creditlink.com  |  Date: 2026-05-19")
r.font.size = Pt(11)
r.font.color.rgb = RGBColor(0x55, 0x55, 0x55)

doc.add_paragraph()

# ---- executive summary ----
add_heading(doc, "Executive Summary", level=1)

add_para(
    doc,
    "WebLedger (webledger.in) is a small, early-stage Indian SaaS company "
    "(~27 employees; ~3,000 users; ~500 firms) selling practice-management and "
    "accounting software to Chartered Accountants, Company Secretaries, Cost "
    "Accountants and Advocates. Their flagship product, WebLedger Office, is "
    "the direct competitor to Bizotic One CRM.",
)

add_para(
    doc,
    "The conclusion of this research is unambiguous: Bizotic's functional "
    "depth already meets or exceeds WebLedger Office. Bizotic has 50+ live "
    "modules in a single unified Next.js application, a working Masters India "
    "/ GSTN integration, end-to-end invoicing and HR, and clean role-based "
    "access. WebLedger, in comparison, ships three fragmented apps on "
    "separate subdomains, has 'Coming Soon' badges on GST Filing, ITR Filing, "
    "TDS Filing and Audit AI on its own Office product page, and has no "
    "real product screenshots on its marketing site.",
)

add_para(
    doc,
    "The gap is not in the product. The gap is in everything outside the "
    "product: multi-tenancy, public signup, billing, a marketing site, a "
    "pricing page, a demo funnel, mobile, and content marketing. This "
    "document describes WebLedger's selling motion in detail, audits "
    "Bizotic's current state honestly, and lays out a four-phase roadmap to "
    "ship Bizotic as a sellable SaaS product.",
    italic=True,
)

doc.add_paragraph()

# ---- section 1 ----
add_heading(doc, "1. WebLedger Product Anatomy", level=1)

add_heading(doc, "1.1 Products and Module Split", level=2)
add_para(
    doc,
    "WebLedger is operated by Webledger Solutions Private Limited "
    "(incorporated October 2021; founder/copyright holder: Ajit Bhansali). "
    "The marketing site presents three products under one brand:",
)

add_table(
    doc,
    header=["Product", "Purpose", "Subdomain", "Bizotic equivalent"],
    rows=[
        ["WebLedger Office",
         "Practice management for CA / CS / CMA / Advocates",
         "office.webledger.in",
         "Bizotic CRM + GST modules (direct competitor)"],
        ["WebLedger Books",
         "Cloud accounting / GST billing for end-businesses",
         "books.webledger.in",
         "Bizotic Invoices / Items / Payments"],
        ["WebLedger Task",
         "Lightweight task tool (per-user pricing)",
         "task.webledger.in",
         "Bizotic Tasks module"],
    ],
    col_widths=[3.5, 6.0, 3.5, 4.5],
    first_col_bold=True,
)
doc.add_paragraph()
add_para(
    doc,
    'On the Office product page WebLedger flags GST Filing, Income Tax Return '
    'Filing, TDS Return Filing, Audit AI, CMA Report AI and Task Management '
    'as "Coming Soon". This is a critical signal: their practice-management '
    'product is still being built out.',
    italic=True,
)

add_heading(doc, "1.2 Pricing (Office)", level=2)
add_para(doc, "All prices are annual and exclusive of GST. No monthly plan exists.")
add_table(
    doc,
    header=["Tier", "Annual price", "Users", "Workboards", "Notice Fetch Credits"],
    rows=[
        ["Basic", "INR 2,999", "1", "3", "100"],
        ["Standard", "INR 5,999", "5", "15", "1,000"],
        ["Business (Recommended)", "INR 11,999", "15", "30", "5,000"],
        ["Enterprise", "Custom", "Unlimited", "Unlimited", "Unlimited"],
    ],
    col_widths=[4.5, 3.0, 2.5, 3.0, 4.0],
    first_col_bold=True,
)
doc.add_paragraph()
add_para(
    doc,
    "Every Office tier ships the same flat feature set (Unlimited Clients & "
    "Invoices, 256 GB Drive, Multi-Firm Invoicing, Role-Based Access, Team "
    "Chat, DSC Management, Timesheet, Attendance, WhatsApp/Email Reminders). "
    "The upsell levers are purely quantitative: seats, workboards, and "
    "notice-fetch credits. Add-on: WhatsApp Automation at INR 10,000 "
    "(Due Date Reminders, Task Updates, Bulk Messaging).",
)

add_heading(doc, "1.3 Pricing (Books)", level=2)
add_table(
    doc,
    header=["Tier", "Annual price", "Businesses", "Branches / Users"],
    rows=[
        ["Grow", "INR 2,999 + GST", "1", "Unlimited"],
        ["Scale (Recommended)", "INR 9,999 + GST", "20", "Unlimited"],
    ],
    col_widths=[5.0, 4.5, 3.5, 4.5],
    first_col_bold=True,
)
doc.add_paragraph()

add_heading(doc, "1.4 Sales Funnel and Lead Capture", level=2)
add_para(
    doc,
    "The funnel is sales-assisted and WhatsApp-first. Visitor lands on the "
    "homepage or product page; the primary CTA opens a modal that collects "
    "Full Name, Phone (+91), Company Size and Product Selection; the visitor "
    "verifies their phone via a 6-digit WhatsApp OTP; from that point "
    "follow-up is conducted manually through WhatsApp. There is no Calendly "
    "embed, no self-serve checkout, and no automated email drip described.",
)
add_para(
    doc,
    "This WhatsApp-OTP pattern is genuinely well-suited to the Indian CA "
    "market and is one of the few tactics worth copying as-is.",
    italic=True,
)

add_heading(doc, "1.5 Mobile", level=2)
add_para(doc, "WebLedger ships two separate Android/iOS apps:")
add_bullet(doc, "Webledger Office (Android): companion app for firm staff and owners.")
add_bullet(doc, "Webledger Client (iOS + Android): a client-facing portal app where the firm's clients can check service status, view invoices and see firm details. Login is by phone number that the firm has registered.")
add_para(
    doc,
    "Mobile availability is not gated by tier. Third-party reviewers note "
    "the apps are companion utilities, not full-parity surfaces.",
)

add_heading(doc, "1.6 Positioning, Trust and Social Proof", level=2)
add_para(doc, 'Homepage headline: "One Product, Countless Solutions."')
add_para(doc, "Stated proof points on homepage: 03 Products, 500+ Businesses, 3,000+ Users, 05 Locations, 20+ Partners.")
add_para(
    doc,
    "Testimonials are short, present only as name + company, with no photos "
    "and no video. No ISO 27001, SOC 2, MSME or Startup India badges are "
    "visible on the public site. The only trust angles deployed prominently "
    'are "Made in India" and the founder being a practising CA.',
)

add_heading(doc, "1.7 GST Integration and Notice-Fetch Credits", level=2)
add_para(
    doc,
    'WebLedger meters its most expensive call ("notice fetch", i.e. pulling '
    "GST notices and returns from the GSTN portal via a third-party API) as "
    "a per-credit usage metric:",
)
add_bullet(doc, "Basic: 100 credits/year")
add_bullet(doc, "Standard: 1,000 credits/year")
add_bullet(doc, "Business: 5,000 credits/year")
add_bullet(doc, "Enterprise: Unlimited")
add_para(
    doc,
    "Other GST features advertised: GSTR-1 generation and filing, GSTR-3B, "
    "GSTR-2A/2B reconciliation, GSTR-9 / 9C annual returns, GSTR-1 vs 3B "
    "comparison, multi-GSTIN single login. Bizotic already has the underlying "
    "Masters India integration (trackReturns, searchGstin) wired up; metering "
    "API calls as credits is straightforward to replicate.",
)

add_heading(doc, "1.8 Competitor Framing", level=2)
add_para(doc, "From their own blog content, WebLedger positions against:")
add_bullet(doc, "Indian incumbents: ICAI Practice Management Software, ERPCA, GenieBooks Practice Management.")
add_bullet(doc, "Global enterprise: CCH iFirm, Zoho Practice, Xero Practice Manager, Karbon, TaxDome, Practice Panther, QuickBooks Practice Management.")
add_bullet(doc, 'Implied targets: Tally, CompuOffice ("legacy desktop").')

doc.add_paragraph()

# ---- section 2 ----
add_heading(doc, "2. WebLedger Marketing and UX Teardown", level=1)

add_heading(doc, "2.1 Landing Page Anatomy", level=2)
add_para(doc, "Section order, top to bottom (webledger.in):")
sections_order = [
    "Nav bar (logo, product dropdown, pricing, blog, contact, Try Free / Book Demo).",
    'Hero ("One Product, Countless Solutions" + sub + dual CTAs). No video, no product screenshot.',
    "Three product cards (Books / Office / Task).",
    'Feature blocks: "Products Designed for Your Success" (6 icon+text tiles).',
    "Integrations logo strip (Amazon, Flipkart, Meesho, Shopify, WordPress, WooCommerce).",
    'Social proof bar (counters: 03 Products / 500+ Businesses / 3,000+ Users / 05 Locations / 20+ Partners).',
    'Tabbed "For Businesses / For Professionals" tools section.',
    '"Industries We Cover" tag cloud (25+ labels).',
    '"This is What Sets Us Apart" + CTAs.',
    '"Made in India, Made for the World" patriotic block.',
    '"Your Privacy Matters" (a brief, soft trust block).',
    "Testimonials (5 quotes, name + company, no photo).",
    "Final CTA banner.",
    "Footer (Products / Books / Office / WorkBoard / Company / Legal).",
]
for i, line in enumerate(sections_order, 1):
    p = doc.add_paragraph(style='List Number')
    r = p.add_run(line)
    r.font.size = Pt(11)

add_para(
    doc,
    "Visual style is teal/cyan accent on white, with card-grid layouts and "
    "Flaticon-style icons. The site is responsive but feels templated rather "
    "than premium. No product screenshots in the hero, no embedded "
    "walkthrough video, and no scroll-driven animation. This is a major gap "
    "to exploit.",
    italic=True,
)

add_heading(doc, "2.2 Pricing Page UX", level=2)
add_bullet(doc, "Annual-only pricing. No monthly/annual toggle.")
add_bullet(doc, 'Four tiers as 4 cards; mid-tier carries a "RECOMMENDED" badge.')
add_bullet(doc, "No feature comparison table below the cards.")
add_bullet(doc, 'Tier CTAs are "Book a Demo" / "Contact Us", not "Start Free Trial".')
add_bullet(doc, "Books has a 7-day free trial, but only via the OTP demo modal, not pure self-serve.")
add_bullet(doc, "WhatsApp automation add-on (INR 10,000) sold as a flat upsell.")

add_heading(doc, "2.3 Demo Booking Flow", level=2)
add_para(
    doc,
    'Clicking "Book a Demo" opens a modal overlay (not a separate page, not '
    "Calendly). Fields: Full Name, Phone (+91), Company Size dropdown "
    "(Individual / 1-5 / 5-20 / 20-50 / 50-100 / 100+), Product Selection. "
    "Submit triggers a 6-digit WhatsApp OTP with a 60-second timer. After "
    "verification, sales follows up by WhatsApp.",
)

add_heading(doc, "2.4 Signup / Login", level=2)
add_para(
    doc,
    'The /login-page/ route is actually a product selector (pick Office, '
    "Books or Task; each opens its own subdomain). There is no true "
    "self-serve email-only signup. The funnel intentionally pushes everyone "
    "through a sales touch. This is a structural opening for Bizotic to "
    "differentiate with a frictionless 14-day trial.",
)

add_heading(doc, "2.5 Trust Signals (What They Have, What They Lack)", level=2)
add_table(
    doc,
    header=["Trust signal", "Status"],
    rows=[
        ["Quantitative counters (firms / users / partners)", "Yes, on homepage"],
        ["Testimonials with photos", "No (placeholder avatars only)"],
        ["Video testimonials", "No"],
        ["ICAI / Startup India / MSME badges", "Not visible publicly"],
        ["ISO 27001 / SOC 2 certifications", "Not visible publicly"],
        ['"Built by a CA" founder credibility', "Present but buried in press"],
        ["30-day money-back guarantee", "Mentioned on About page, not pricing"],
        ["Security/compliance landing page", "None"],
        ["Customer case studies", "None"],
    ],
    col_widths=[8.5, 7.5],
    first_col_bold=True,
)
doc.add_paragraph()

add_heading(doc, "2.6 Content Marketing", level=2)
add_bullet(doc, "Blog at /blogs/ with 100+ articles: GST guides, accounting comparisons, ITR/budget content. Posting cadence consistent through January 2026.")
add_bullet(doc, 'Geo-targeted city landing pages (e.g. /in/accounting-software-in-delhi/) claiming local firm counts ("80+ businesses in Delhi").')
add_bullet(doc, 'Self-ranking comparison articles ("Top 10 Accounting Software India 2026") that include WebLedger near the top.')
add_bullet(doc, "YouTube channel (@webledger) with intro and tutorial content, low production polish.")
add_bullet(doc, "No public WhatsApp/Telegram community; no Discord.")

add_heading(doc, "2.7 Sitemap (Public Pages Confirmed)", level=2)
add_table(
    doc,
    header=["URL", "Purpose"],
    rows=[
        ["webledger.in/", "Homepage"],
        ["webledger.in/pricing/", "Pricing (combined)"],
        ["webledger.in/office/", "Office product page"],
        ["webledger.in/accounting/ and /books/", "Books product pages"],
        ["webledger.in/task/", "Task product page"],
        ["webledger.in/client-management/", "Feature page"],
        ["webledger.in/ecommerce-accounting/", "Vertical page"],
        ["webledger.in/blogs/", "Blog index"],
        ["webledger.in/about-us/", "About"],
        ["webledger.in/contact/", "Contact"],
        ["webledger.in/login-page/", "Product selector login"],
        ["webledger.in/privacy-policy/", "Legal"],
        ["office.webledger.in / books.webledger.in", "Product apps"],
        ["wiki.webledger.in/login", "Docs / help"],
    ],
    col_widths=[8.0, 8.0],
    first_col_bold=True,
)
doc.add_paragraph()
add_para(
    doc,
    "Missing or not found: a /features standalone page, a /signup standalone "
    "page, a /security page, a /integrations page, and any /case-studies "
    "page. Each of these is a credible opening for a competitor.",
    italic=True,
)

# ---- section 3 ----
add_heading(doc, "3. Bizotic One CRM - Current State Audit", level=1)
add_para(
    doc,
    "An honest inventory of what already exists in the Bizotic codebase, so "
    "the roadmap below is concrete:",
)

add_heading(doc, "3.1 Public Surface", level=2)
add_bullet(doc, "src/app/page.js redirects '/' straight to /login. There is no landing page.")
add_bullet(doc, "No /pricing, /features, /about, /book-demo or /signup route anywhere.")
add_bullet(doc, "Unauthenticated visitors see only the login page.")
add_bullet(doc, "Branding is consistent ('Bizotic' / 'Bizotic Technologies'). Logo at public/logo.png.")

add_heading(doc, "3.2 Signup and User Creation", level=2)
add_bullet(doc, "No public signup route in the codebase.")
add_bullet(doc, "Users are created exclusively by admins via POST /api/users.")
add_bullet(doc, "Auth is custom JWT + bcrypt; no OAuth, no passwordless, no email-verify flow.")

add_heading(doc, "3.3 Multi-tenancy", level=2)
add_bullet(doc, "No Organization, Tenant or Workspace model in prisma/schema.prisma.")
add_bullet(doc, "No organizationId / tenantId column on Client, Invoice, Deal, Lead, Task, Attendance or any GST entity.")
add_bullet(doc, "Effectively single-org-per-deployment. Selling to multiple firms today would require running multiple instances.")

add_heading(doc, "3.4 Billing and Subscriptions", level=2)
add_bullet(doc, "Zero Stripe / Razorpay / PayPal integration anywhere.")
add_bullet(doc, "No Subscription, Plan or PriceTier models.")
add_bullet(doc, "The existing 'Billing' model is a per-task ledger entry, not a subscription processor.")
add_bullet(doc, "No trial system, no seat licensing, no plan enforcement middleware.")

add_heading(doc, "3.5 Feature Modules (Already Shipped)", level=2)
add_table(
    doc,
    header=["Domain", "Modules"],
    rows=[
        ["CRM core", "Contacts, Deals, Leads, Dashboards (Deals/Leads/Growth/Revenue/Executive)"],
        ["Accounting & compliance", "GST (filings, notices, taxpayer search, registrations, cancels, log), Income Tax, Audit, Balance Sheet, CA Certificates, MCA"],
        ["Billing", "Invoices, Estimates, Proformas, Credit Notes, Delivery Challans, Sale Orders, Payment In/Out, Net Price Quotes"],
        ["HR / Payroll", "Attendance, Leave, WFH, Holidays, Teams, Departments, HR Policies (PDF upload/download)"],
        ["Operations", "Tasks, Activities, Calendar, Chat (Pusher), Time Logs, Expenses, Items / Inventory"],
        ["Admin", "User management, Roles & Permissions (RBAC), Company settings, Support tickets, Audit log, FAQs, Policies, Privacy"],
    ],
    col_widths=[4.5, 11.5],
    first_col_bold=True,
)
doc.add_paragraph()

add_heading(doc, "3.6 GST Integration", level=2)
add_bullet(doc, "src/lib/mastersIndia.js wraps Masters India / AutoTax: trackReturns(gstin, fy), searchGstin(gstin), with token caching and 401-retry.")
add_bullet(doc, "10+ GST-specific Prisma models (GstFilingEntry, GstSuspendEntry, GstNoticeEntry, GstRegistrationEntry, GstCancelEntry, GstActivity, GstDetail, etc.).")
add_bullet(doc, "GSTR1 / GSTR3B / GSTR9 / GSTR9C / CMP08 tracking with auto-detection of QRMP vs Regular.")
add_bullet(doc, "No per-org metering of API calls (this is exactly what WebLedger's notice-fetch credits do).")

add_heading(doc, "3.7 Mobile", level=2)
add_bullet(doc, "No React Native / Expo / Capacitor in package.json.")
add_bullet(doc, "No PWA manifest, no service worker.")
add_bullet(doc, "Desktop-responsive web only.")

add_heading(doc, "3.8 The Honest Gap Matrix", level=2)
add_table(
    doc,
    header=["Area", "Bizotic", "WebLedger", "SaaS-ready?"],
    rows=[
        ["Functional depth", "50+ modules, unified", "Office mostly done; key features 'Coming Soon'", "Bizotic ahead"],
        ["GST / Masters India", "Wired up, tested", "Wired up, metered as credits", "Parity"],
        ["Public landing page", "None", "Full site", "Blocking"],
        ["Public pricing page", "None", "Yes, annual-only", "Blocking"],
        ["Self-serve signup", "Admin-only", "Semi-gated (OTP)", "Blocking"],
        ["Multi-tenancy", "None", "Yes", "Blocking"],
        ["Payment / subscription", "None", "Yes", "Blocking"],
        ["Mobile app / PWA", "None", "Two native apps", "Gap, not blocking"],
        ["Marketing content", "None", "100+ blog posts, geo pages", "Gap, not blocking"],
        ["Trust signals", "None public", "Counters + thin testimonials", "Gap, easy win"],
    ],
    col_widths=[3.5, 4.0, 5.5, 3.0],
    first_col_bold=True,
)
doc.add_paragraph()
add_callout(
    doc,
    "Bottom line",
    "Bizotic's product is genuinely stronger than WebLedger Office on a "
    "feature-by-feature basis. What is missing is the SaaS commercialization "
    "layer: multi-tenancy, billing, signup, landing, pricing, and content. "
    "These are all build-able in a defined timeframe.",
)
doc.add_paragraph()

# ---- section 4 ----
add_heading(doc, "4. Roadmap - Phase 1: Make Bizotic Sellable", level=1)
add_para(
    doc,
    "Until Phase 1 ships, Bizotic cannot accept money from a stranger on "
    "the internet. This is the only phase that matters in the short term. "
    "Estimated effort: 4-6 weeks.",
    italic=True,
)

add_heading(doc, "4.1 Multi-tenancy (foundation)", level=2)
add_bullet(doc, "Add an Organization model in prisma/schema.prisma with fields: id, name, slug, ownerUserId, gstin, planId, createdAt.")
add_bullet(doc, "Add organizationId (FK + index) to every domain model: User, Client, Invoice, InvoiceItem, Payment, Deal, Lead, Task, Activity, Attendance, LeaveRequest, WfhRequest, Holiday, Team, Department, Expense, ChatMessage, GstFilingEntry, GstNoticeEntry, GstSuspendEntry, GstActivity, GstDetail, AccountingClient, AccountingGstDetail, and all other tenant-scoped tables.")
add_bullet(doc, "Update src/lib/auth.getAuthUser() to also resolve and attach the user's organizationId.")
add_bullet(doc, "Update every Prisma query in src/app/api/* to filter by organizationId. Add a Prisma extension or query helper to enforce this at one place.")
add_bullet(doc, "Add a new role: org-owner (super-admin within an org, but not a platform admin).")

add_heading(doc, "4.2 Public Signup Flow", level=2)
add_bullet(doc, "New marketing route group: src/app/(marketing)/, with the /, /pricing, /features, /about, /security, /contact pages outside the auth-gated layout.")
add_bullet(doc, "New POST /api/auth/signup endpoint: create Organization + first User (role org-owner) + send email verification via SES.")
add_bullet(doc, "Email verification token model and GET /api/auth/verify/[token] endpoint.")
add_bullet(doc, "Onboarding wizard at /onboarding: collect firm name, GSTIN, team size, primary use case (CA office vs accounting firm vs hybrid).")
add_bullet(doc, "Update src/proxy.js to allow the marketing routes for unauthenticated traffic, and to redirect authenticated users away from /login and /signup.")

add_heading(doc, "4.3 Billing (Razorpay)", level=2)
add_bullet(doc, "Add Plan, Subscription, BillingInvoice, BillingPayment models in Prisma (use BillingInvoice to avoid collision with the existing customer-facing Invoice model).")
add_bullet(doc, "Razorpay Subscriptions integration. Required env: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET.")
add_bullet(doc, "Webhook handler at /api/billing/razorpay/webhook for subscription.activated / charged / cancelled / paused / completed events. Use idempotency on Razorpay event id.")
add_bullet(doc, "/api/billing/checkout to create a Razorpay subscription for a given plan + return the checkout URL.")
add_bullet(doc, "Plans seeded: BASIC, STANDARD, BUSINESS, ENTERPRISE matching WebLedger's tier shape, but with both monthly and annual billing cycles (their annual-only model is your edge).")

add_heading(doc, "4.4 Plan Enforcement Middleware", level=2)
add_bullet(doc, "src/lib/plans.js exporting PLAN_LIMITS = { BASIC: { users, workboards, gstCredits }, ... }.")
add_bullet(doc, "Helper canAddUser(org), canCreateWorkboard(org), canSpendGstCredit(org). Wrap relevant route handlers.")
add_bullet(doc, "GST credit ledger: increment counters in a GstApiCallLog model on each Masters India call (trackReturns, searchGstin). Block when credit balance is zero.")
add_bullet(doc, "Expose plan + remaining credits + seat usage in DashboardShell header for visibility.")

add_heading(doc, "4.5 Public Landing Page", level=2)
add_bullet(doc, "src/app/(marketing)/page.js: hero with real Bizotic dashboard screenshot (use a MacBook frame mockup), dual CTAs ('Start 14-day free trial' / 'Book a demo').")
add_bullet(doc, "Sections: features (with real screenshots), how-it-works, pricing teaser, testimonials, FAQ, footer.")
add_bullet(doc, "Embed a 60-90 second Loom or self-hosted walkthrough video just below the hero. WebLedger has none.")
add_bullet(doc, "Trust block: 'Hosted on AWS + Neon', 30-day money-back, backup policy, your security posture.")

doc.add_paragraph()

# ---- section 5 ----
add_heading(doc, "5. Roadmap - Phase 2: Match WebLedger's Selling Motion", level=1)
add_para(doc, "Estimated effort: 3-4 weeks after Phase 1.", italic=True)

add_bullet(doc, "Demo booking modal with WhatsApp OTP (Name + Phone + Firm Size + Product). Use a transactional WhatsApp Business API provider (Gupshup, Interakt, AiSensy, MSG91).")
add_bullet(doc, "Pricing page with monthly/annual toggle, 'Most Popular' visual badge on mid-tier, full feature comparison table below the cards (this is the comparison table WebLedger does not have).")
add_bullet(doc, "Standalone /features, /about, /contact, /security pages.")
add_bullet(doc, "Trust block on the landing page: 30-day money-back guarantee, 'Built on AWS + Neon Postgres', DPIIT badge (if registered), founder credibility.")
add_bullet(doc, "Onboarding wizard: first-login walkthrough that triggers 'Add first client', 'Sync first GSTIN', 'Send first invoice'. Empty-state CTAs throughout the app.")
add_bullet(doc, "Email drip campaign (SES + a simple scheduler) for new signups: day 0 welcome, day 1 'Sync your first GSTIN', day 3 'Add your team', day 7 trial-status nudge.")

doc.add_paragraph()

# ---- section 6 ----
add_heading(doc, "6. Roadmap - Phase 3: Beat WebLedger on Differentiation", level=1)
add_para(doc, "Ongoing.", italic=True)
add_bullet(doc, "PWA wrapper: manifest.json + service worker. Lets users install Bizotic to the home screen on Android/iOS without building native apps.")
add_bullet(doc, "Client portal: a /portal/ sub-app where the CA firm's clients log in to see their service status, download invoices, upload documents. WebLedger ships this as a separate native app; Bizotic can ship it as a route in the same Next.js app.")
add_bullet(doc, "Tally importer: WebLedger talks about Tally but ships no connector. A working Tally XML / DBF importer closes deals.")
add_bullet(doc, "WhatsApp / Telegram broadcast channel ('Bizotic GST Alerts') with monthly GST deadlines and budget updates. Zero marginal cost, daily brand recall.")
add_bullet(doc, "SEO content engine: monthly 'GST filing deadlines for [month]' post; geo-landing pages for Mumbai, Bangalore, Chennai, Hyderabad, Pune, Ahmedabad; a 'Bizotic vs WebLedger' comparison page (ranks for both names).")
add_bullet(doc, "Notice-fetch credit metering with public credit-balance display and credit top-up purchase.")

doc.add_paragraph()

# ---- section 7 ----
add_heading(doc, "7. Roadmap - Phase 4: Beyond WebLedger", level=1)
add_bullet(doc, "Tally / Zoho Books / bank-statement importers.")
add_bullet(doc, "AI features that WebLedger only markets as 'Coming Soon': Audit AI, CMA Report AI, Ledger Scrutiny. Pick one and ship it.")
add_bullet(doc, "Native iOS / Android apps (React Native or Capacitor wrap of the PWA).")
add_bullet(doc, "ISO 27001 / SOC 2 audit and a public security & compliance page. CAs handle PAN/Aadhaar/financial data; this is a buying criterion they will pay for.")
add_bullet(doc, "Partner / reseller programme. WebLedger advertises '20+ Partners'; Indian CA-software sales is heavily channel-driven.")

doc.add_paragraph()

# ---- section 8 ----
add_heading(doc, "8. Tactical Recommendations to Copy and to Avoid", level=1)

add_heading(doc, "Copy from WebLedger", level=2)
add_bullet(doc, "WhatsApp OTP demo-capture modal. Single best Indian-market tactic on their site.")
add_bullet(doc, "Flat feature set across tiers; differentiate by seats and credits, not feature gates. Lower support burden, cleaner upgrade story.")
add_bullet(doc, "Notice-fetch credits as a usage metric. You are already paying for Masters India calls; passing them through as a metered quota is honest and clean.")
add_bullet(doc, "Three-tier + Enterprise pricing structure with a Recommended badge on the middle tier.")
add_bullet(doc, "Per-firm 'Made in India' positioning combined with founder credibility.")
add_bullet(doc, "Geo-targeted city landing pages for SEO capture.")

add_heading(doc, "Do not copy", level=2)
add_bullet(doc, "Three fragmented apps on three subdomains with a product-selector login screen. Bizotic's unified sidebar is a real advantage.")
add_bullet(doc, "Annual-only billing. Offer monthly with a discount on annual. WebLedger's annual lock-in is a friction point.")
add_bullet(doc, "Hero with no product screenshot and no video. Always show the product.")
add_bullet(doc, "Sales-gated trials. Offer a real 14-day self-serve trial with email signup.")
add_bullet(doc, '"Coming Soon" badges on critical features (GST Filing, ITR Filing) of the very product you are selling.')

doc.add_paragraph()

# ---- section 9 ----
add_heading(doc, "9. Sources", level=1)
add_para(doc, "Primary (WebLedger first-party):", bold=True)
sources_primary = [
    "https://webledger.in/",
    "https://webledger.in/pricing/",
    "https://webledger.in/office/",
    "https://webledger.in/accounting/",
    "https://webledger.in/books/",
    "https://webledger.in/task/",
    "https://webledger.in/client-management/",
    "https://webledger.in/gst-filing-software/",
    "https://webledger.in/about-us/",
    "https://webledger.in/contact/",
    "https://webledger.in/blogs/",
    "https://webledger.in/login-page/",
    "https://webledger.in/practice-management-tools-for-ca-firms-2026/",
    "https://webledger.in/top-10-small-business-accounting-software-india-2026/",
    "https://webledger.in/in/accounting-software-in-delhi/",
    "https://apps.apple.com/sg/app/webledger-client/id6760401490",
    "https://play.google.com/store/apps/details?id=com.webledger.office",
]
for s in sources_primary:
    add_bullet(doc, s)

add_para(doc, "Third-party / review aggregators:", bold=True)
sources_third = [
    "https://www.softwaresuggest.com/webledger",
    "https://softwarefinder.com/accounting-software/webledger",
    "https://www.g2.com/products/ajit-bhansali-webledger/reviews",
    "https://tracxn.com/d/companies/webledger/",
    "https://www.softwareworld.co/software/webledger-reviews/",
    "https://www.youtube.com/@webledger",
]
for s in sources_third:
    add_bullet(doc, s)

doc.add_paragraph()
end_p = doc.add_paragraph()
end_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = end_p.add_run("--- End of Report ---")
r.italic = True
r.font.color.rgb = RGBColor(0x88, 0x88, 0x88)

# save
out_path = r"c:\Users\GANESH\projects\user based crm\Bizotic_One_CRM\WebLedger_Research_and_Bizotic_SaaS_Roadmap.docx"
doc.save(out_path)
print(f"Saved: {out_path}")
