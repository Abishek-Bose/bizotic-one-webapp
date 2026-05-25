# Generates the WebLedger vs Bizotic One CRM comparison + update-plan Word doc.
# Run: python scripts/gen_webledger_comparison_doc.py
from docx import Document
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import datetime

BRAND = RGBColor(0x1F, 0x4E, 0x79)      # deep blue
ACCENT = RGBColor(0xC0, 0x39, 0x2B)     # red for risk
GREEN = RGBColor(0x2E, 0x7D, 0x32)
GREY = RGBColor(0x55, 0x55, 0x55)

doc = Document()

# ---- base styles ----
normal = doc.styles['Normal']
normal.font.name = 'Calibri'
normal.font.size = Pt(10.5)

def shade(cell, hexcolor):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), hexcolor)
    tcPr.append(shd)

def set_cell(cell, text, bold=False, color=None, size=9.5, white=False):
    cell.text = ''
    p = cell.paragraphs[0]
    run = p.add_run(text)
    run.bold = bold
    run.font.size = Pt(size)
    if white:
        run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
    elif color:
        run.font.color.rgb = color

def table(headers, rows, widths=None, header_fill='1F4E79'):
    t = doc.add_table(rows=1, cols=len(headers))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.style = 'Light Grid Accent 1'
    hdr = t.rows[0].cells
    for i, h in enumerate(headers):
        set_cell(hdr[i], h, bold=True, white=True, size=9.5)
        shade(hdr[i], header_fill)
    for r in rows:
        cells = t.add_row().cells
        for i, val in enumerate(r):
            txt = val[0] if isinstance(val, tuple) else val
            col = val[1] if isinstance(val, tuple) else None
            set_cell(cells[i], txt, color=col, size=9.5)
    if widths:
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Inches(w)
    doc.add_paragraph()
    return t

def h1(text):
    p = doc.add_heading(text, level=1)
    for run in p.runs:
        run.font.color.rgb = BRAND
    return p

def h2(text):
    p = doc.add_heading(text, level=2)
    for run in p.runs:
        run.font.color.rgb = BRAND
    return p

def para(text, bold=False, color=None, italic=False):
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.bold = bold
    run.italic = italic
    if color:
        run.font.color.rgb = color
    return p

def bullet(text, color=None, bold_lead=None):
    p = doc.add_paragraph(style='List Bullet')
    if bold_lead:
        r = p.add_run(bold_lead)
        r.bold = True
        if color:
            r.font.color.rgb = color
    r2 = p.add_run(text)
    if color and not bold_lead:
        r2.font.color.rgb = color
    return p

def numbered(text, bold_lead=None):
    p = doc.add_paragraph(style='List Number')
    if bold_lead:
        r = p.add_run(bold_lead)
        r.bold = True
    p.add_run(text)
    return p

# =========================================================
# TITLE PAGE
# =========================================================
title = doc.add_paragraph()
title.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = title.add_run('Bizotic One CRM')
r.bold = True
r.font.size = Pt(30)
r.font.color.rgb = BRAND

sub = doc.add_paragraph()
sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = sub.add_run('Competitive Comparison vs WebLedger\n& Product Update Plan for Market Launch')
r.font.size = Pt(15)
r.font.color.rgb = GREY

doc.add_paragraph()
meta = doc.add_paragraph()
meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = meta.add_run('Prepared: ' + datetime.date.today().strftime('%d %B %Y') +
                 '   |   Status: post Phases 1–4 (multi-tenancy, billing, portal, PWA, AI, WhatsApp)')
r.font.size = Pt(10)
r.font.color.rgb = GREY
r.italic = True

doc.add_paragraph()
note = doc.add_paragraph()
note.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = note.add_run('Research conducted by two parallel deep-study agents (Claude Sonnet): '
                 'one teardown of webledger.in + competitors, one internal codebase audit.')
r.font.size = Pt(9)
r.font.color.rgb = GREY
r.italic = True

doc.add_page_break()

# =========================================================
# EXECUTIVE SUMMARY
# =========================================================
h1('1. Executive Summary')
para('Bizotic One CRM is already ahead of WebLedger on practice-management breadth, CRM, and HR/operations, '
     'but behind on core accounting depth (reconciliation, real e-invoicing, ITR/TDS computation, double-entry '
     'ledgers). More urgently, the product carries several "demo-killer" issues — fabricated marketing content, '
     'a stubbed e-invoice that returns a fake IRN, modules that are claimed but only implemented as task-filter '
     'shortcuts, and no trial enforcement — that will end a sales call with an informed Chartered Accountant '
     'before features even matter.', )
para('WebLedger is a small company (~27 employees, ~₹4 lakh ARR, only one verifiable public review). Its biggest '
     'weakness is that ITR and TDS filing are still "Coming Soon," and it has no GST notice management, no Tally '
     'import, and no public API. Bizotic already ships GST notice tracking, Tally import (clients), an AI assist '
     'lane, WhatsApp automation, full RBAC, attendance/HR, team chat, and a real multi-tenant Razorpay billing '
     'stack — a genuine market opening.', )
para('Recommendation: a three-phase plan. Phase 5 (Sellability & Trust) is fast and removes the demo blockers; '
     'Phases 6–7 (GST reconciliation + real e-invoice, then ITR/TDS computation) build the competitive moat — '
     'ideally shipped before WebLedger completes its own roadmap.', bold=True, color=BRAND)

# =========================================================
# WEBLEDGER TEARDOWN
# =========================================================
h1('2. WebLedger — Competitive Teardown')
para('WEBLEDGER SOLUTIONS PRIVATE LIMITED. Founded 2021, Bengaluru/Surat. ~27 employees, ~₹4.02 lakh revenue '
     '(FY ending Mar 2025), bootstrapped. Positioning: "One Product, Countless Solutions" — an end-to-end '
     'Books (accounting) + Office (practice management) + AI suite for CAs/CS/CMAs and MSMEs.', italic=True, color=GREY)

h2('2.1 Module inventory')
table(
    ['Module', 'What it does', 'Maturity'],
    [
        ['Office (practice mgmt)', 'Clients, tasks/workboards, DSC, multi-firm invoicing, WhatsApp, attendance', 'Live, core'],
        ['Books (accounting)', 'GST billing, e-invoice (IRN), e-way bill, GSTR-1/2B/3B/9/9C, inventory, bank rec', 'Live'],
        ['Client management', 'Profiles, portal credential vault, document vault, service tagging', 'Live, detailed'],
        ['Task / workboard', 'Kanban, sub-tasks, auto-recurring, role auto-assign, time tracking', 'Live, praised'],
        ['DSC management', 'Status/expiry tracking, password vault, DSC ordering on behalf of clients', 'Live'],
        ['WhatsApp automation', 'Bulk + templated alerts; sold as ₹10,000 add-on', 'Live (paid add-on)'],
        ['Audit AI', 'Ledger scrutiny, Schedule III balance sheet, ratio analysis', 'Early-mid stage'],
        ['CMA report', 'Forms II–V, multi-year projections, loan eligibility', 'Live (differentiator)'],
        ['Retail loans', 'Loan-application pipeline tracker (DSA workflow)', 'Early stage'],
        ['E-commerce sync', 'Amazon/Flipkart/Meesho/Shopify order + GST reconciliation', 'Live'],
        ['ITR / Income Tax', 'Income-tax return filing', ('COMING SOON — not live', ACCENT)],
        ['TDS', 'TDS returns (24Q/26Q/27Q), Form 16/16A', ('COMING SOON — not live', ACCENT)],
        ['ROC / MCA', 'Company secretarial / MCA filings', ('Absent', ACCENT)],
        ['GST notice mgmt', 'Tracking notices + responses', ('Absent', ACCENT)],
        ['Tally import', 'Migrate existing client Tally data', ('Absent', ACCENT)],
        ['Public API', 'Third-party / Zapier integration', ('Absent', ACCENT)],
    ],
    widths=[1.6, 3.6, 1.5]
)

h2('2.2 Pricing (annual, ex-GST)')
para('Office (practice management):', bold=True)
table(
    ['Plan', 'Price/yr', 'Users', 'Workboards', 'Notice credits'],
    [
        ['Basic', '₹2,999', '1', '3', '100'],
        ['Standard', '₹5,999', '5', '15', '1,000'],
        ['Business', '₹11,999', '15', '30', '5,000'],
        ['Enterprise', 'Custom', 'Unlimited', 'Unlimited', 'Unlimited'],
    ],
    widths=[1.3, 1.2, 1.0, 1.4, 1.4]
)
para('Books (accounting): Grow ₹2,999/yr (1 business) · Scale ₹9,999/yr (20 businesses). '
     'WhatsApp automation add-on ₹10,000. Note: Books and Office are sold separately (two subscriptions).',
     italic=True, color=GREY)
para('Bizotic’s plan ladder already mirrors this (Basic/Standard/Business/Enterprise at the same user & '
     'credit tiers) but offers BOTH monthly and annual cycles — a packaging edge over WebLedger’s annual-only model.',
     color=GREEN)

h2('2.3 User complaints (sourced)')
for t in [
    'ITR and TDS filing missing — users must run KDK/Winman/ClearTax in parallel.',
    'No mobile app parity — apps exist but reviewers flag the mobile experience as weak.',
    'Bulk upload is slow; occasional UI lag.',
    'Limited report customization (pre-built formats only).',
    'Onboarding is too detailed / time-consuming.',
    'No public API; no Tally import; no GST notice management.',
    'Very small company — support capacity and long-term viability are buyer concerns.',
    'Marketing hyperbole (blog claims blockchain/AR/VR/quantum) vs a much simpler real product.',
]:
    bullet(t)

h2('2.4 Competitive landscape (the one thing each rival does better)')
table(
    ['Competitor', 'Strongest differentiator'],
    [
        ['KDK Spectrum Cloud', 'Deepest ITR+TDS+GST in one tool; notice mgmt; Tally import; proven scale (1.5L+ users)'],
        ['ClearTax (TaxCloud)', 'Brand trust; deepest GST reconciliation engine; AIS/26AS pre-fill (TaxCloud sunsetting Mar 2026)'],
        ['Zoho Books', 'Best accounting UX; ecosystem lock-in (CRM/Payroll/Inventory)'],
        ['Winman CA-ERP', 'ITR depth; offline reliability; trusted CA brand'],
        ['Marg ERP', 'Dominant retail/distribution inventory; 1M+ users; GST 2.0 depth'],
        ['Refrens', 'Cleanest invoicing UI; GSTR JSON without utility tools; freemium'],
    ],
    widths=[1.8, 5.0]
)

# =========================================================
# CURRENT STATE
# =========================================================
h1('3. Bizotic One CRM — Current State (post Phases 1–4)')
para('Internal codebase audit summary. "Depth" = how complete the implementation is, not whether a menu item exists.',
     italic=True, color=GREY)

h2('3.1 What is genuinely built (full depth)')
for t in [
    'CRM: Clients, Leads, Deals (Kanban + pipelines, convert-to-client).',
    'Tasks: full workflow keyed to accounting categories, attachments, time tracking, billing link.',
    'GST tracker: GSTR-1/1-QRMP/3B/3B-QRMP/Composition/9/9C/TDS-GST, auto-QRMP detection, Masters India portal sync, notices, suspend, cancel, registration, Form 10, taxpayer search, immutable activity log.',
    'Invoicing: sale invoice/estimate/proforma/credit note/challan/sale order, GST CGST/SGST/IGST, PDF, share link, recurring, partial payments; Net Price Quotes; Payments (in/out).',
    'HR/Ops: Attendance (geo-gate + IP allowlist + auto-checkout), Leave, WFH, Holidays, HR Policies, Daily Reports.',
    'Collaboration: real-time Team Chat (Pusher), Calendar + reminders, Notifications bell.',
    'Platform: full RBAC (5 roles, 31 permissions, per-user overrides), multi-tenancy (row-level forOrg scoping), Razorpay subscription billing + webhooks + credit metering, signup/email-verify/14-day trial/onboarding checklist, login security.',
    'Marketing site with SEO, Phase-4 AI assist (anomaly scan, CMA draft), WhatsApp automation (settings, audit log, opt-out consent, broadcast, reminder cron).',
]:
    bullet(t, color=GREEN)

h2('3.2 Built but partial / thin')
for t in [
    'Income Tax, Audit, Balance Sheet/CMA, CA Certificate — "overview" pages are task-filter shortcuts, NOT real modules.',
    'E-Invoice (IRN) — payload builder complete but provider is a stub returning a fake IRN (mock:true).',
    'MCA — form sub-categories + status + activity log, but no MCA portal sync.',
    'DSC — per-client expiry/status tracking, no OTP/USB push or ordering.',
    'Items/Inventory — CRUD + stock adjustments, no purchase orders/procurement.',
    'Expenses — flat log, no double-entry / chart of accounts.',
    'Client portal — OTP login, filing-status + invoice + document exchange, but bare-bones.',
    'Tally import — clients (ledger masters) only; no vouchers/transactions.',
    'PWA — service-worker registration only; no meaningful offline cache; no real mobile app.',
    'Global search — clients/tasks/leads/deals only; misses invoices, GSTINs, accounting clients.',
]:
    bullet(t)

h2('3.3 Multi-tenancy / SaaS readiness — risk flags')
for t in [
    'No trial-end enforcement: trialEndsAt is set but never checked at a gate; firms keep full access indefinitely.',
    'No in-app upgrade path: checkout API exists but is not surfaced in any admin page.',
    'next-auth is in package.json but completely unused (dead weight / confusion).',
    'Masters India token cache is in-memory (re-login per serverless cold start — perf, not correctness).',
    'organizationId is nullable on most models; raw prisma (non-forOrg) queries could leak cross-tenant if misused.',
]:
    bullet(t, color=ACCENT)

# =========================================================
# HEAD TO HEAD
# =========================================================
h1('4. Head-to-Head: Bizotic vs WebLedger')
table(
    ['Capability', 'Bizotic One', 'WebLedger', 'Verdict'],
    [
        ['CRM (leads/deals/pipeline)', 'Full', 'Minimal/none', ('Bizotic wins', GREEN)],
        ['Practice/task management', 'Full', 'Full (praised)', 'Parity'],
        ['GST filing tracker', 'Full + portal sync', 'Live', 'Parity'],
        ['GST notice management', 'Full', ('Absent', ACCENT), ('Bizotic wins', GREEN)],
        ['Tally import', 'Partial (clients)', ('Absent', ACCENT), ('Bizotic wins', GREEN)],
        ['Attendance / HR / payroll-ops', 'Full', 'Partial', ('Bizotic wins', GREEN)],
        ['Team chat / daily reports', 'Full', 'None', ('Bizotic wins', GREEN)],
        ['WhatsApp automation', 'Full (incl. opt-out, audit)', 'Live (paid add-on)', 'Parity'],
        ['DSC management', 'Partial', 'Full (incl. ordering)', ('WebLedger wins', ACCENT)],
        ['GST 2A/2B reconciliation', ('Absent', ACCENT), 'Basic', ('WebLedger wins', ACCENT)],
        ['E-invoice (IRN) / e-way bill', ('Stub only', ACCENT), 'Live', ('WebLedger wins', ACCENT)],
        ['Double-entry accounting / bank rec', ('Absent', ACCENT), 'Live (Books)', ('WebLedger wins', ACCENT)],
        ['ITR computation', ('Task label only', ACCENT), ('Coming soon', ACCENT), 'Both weak — race'],
        ['TDS computation', ('Task label only', ACCENT), ('Coming soon', ACCENT), 'Both weak — race'],
        ['CMA report', 'AI text draft', 'Structured (Forms II–V)', ('WebLedger wins', ACCENT)],
        ['Mobile app', ('Thin PWA', ACCENT), 'Weak apps', 'Both weak — winnable'],
        ['Multi-tenant SaaS billing', 'Full (monthly+annual)', 'Annual only', ('Bizotic wins', GREEN)],
        ['AI assist', 'Anomaly + CMA + notice', 'Audit AI (early)', 'Parity'],
    ],
    widths=[2.3, 1.7, 1.5, 1.3]
)

# =========================================================
# UPDATE PLAN
# =========================================================
h1('5. Update Plan')

h2('Phase 5 — Sellability & Trust (do first; fast)')
para('Removes the issues that kill a demo. Mostly polish/honesty, not big builds — days, not weeks.', italic=True, color=GREY)
table(
    ['Item', 'Action', 'File / area'],
    [
        ['Stub e-invoice returns fake IRN', 'Hide behind "coming soon" until a real GSP is wired', 'src/lib/einvoice.js'],
        ['Fabricated testimonials + 6 fake logos', 'Replace with "be the first" / real beta quotes', 'src/app/(marketing)/page.js'],
        ['"DreamsTechnologies" template credit', 'Remove credit lines', 'globals.css:7,644'],
        ['Marketing claims unbuilt features', 'Align copy: reconciliation/e-invoice not yet live', 'features/home'],
        ['Thin modules look like real ones', 'Label IT/Audit/BS/CA-Cert as trackers, or deepen', '(admin) overview pages'],
        ['No trial enforcement', 'Gate access after trialEndsAt; show upgrade prompt', 'proxy.js / plans.js'],
        ['No in-app upgrade button', 'Surface checkout flow + plan limit → Upgrade CTA', 'admin billing page'],
        ['Global search too narrow', 'Add invoices, GSTINs, accounting clients to Ctrl+K', 'GlobalSearch.js / /api/search'],
        ['Overloaded sidebar (50+ links)', 'Progressive disclosure, pin/favorites, search-nav', 'Sidebar.js'],
        ['Dated window.confirm on delete', 'Replace with branded confirm modal', 'tasks/page.js:159'],
        ['Legacy Billing vs new Invoice', 'Retire legacy Billing model from billing UI', 'billing/page.js'],
        ['Dead next-auth dependency', 'Remove from package.json', 'package.json'],
    ],
    widths=[2.2, 3.0, 1.8]
)

h2('Phase 6 — GST Reconciliation + Real E-Invoice / E-Way Bill (the moat)')
for t in [
    'GSTR-2A/2B vs purchase-register reconciliation: import purchase data, many-to-many matching, mismatch flags, ITC summary. (#1 thing CAs spend hours on; WebLedger’s is basic.)',
    'Real e-invoice (IRN) via a GSP (ClearTax / Cygnet / Masters India) — you already have the payload builder.',
    'E-way bill generation + tracking + portal sync.',
    'Deepen Tally import to vouchers/journals (not just client masters).',
]:
    bullet(t)

h2('Phase 7 — ITR + TDS Computation (beat WebLedger to its own roadmap)')
for t in [
    'Structured ITR data entry + computation worksheet, 26AS/AIS pre-fill, JSON generation for the IT portal.',
    'TDS returns (24Q/26Q/27Q/27EQ), challan tracking, Form 16/16A generation.',
    'Both are WebLedger’s declared "coming soon" — shipping first captures their core users’ full workflow.',
]:
    bullet(t)

h2('Cross-cutting UX & "more user-friendly" track')
for t in [
    'Client portal upgrade: deadline calendar, document-request flow, new-document notifications, online UPI/netbanking payment — so the portal becomes the CA’s own pitch to clients.',
    'Bulk operations everywhere (multi-select status change, reassign, filtered export).',
    'Document vault: folders, version history, expiry tracking (certificates/DSC).',
    'A real mobile app or meaningful PWA offline (field-ready client lookup, DSC status, WhatsApp, attendance).',
    'Modernize data fetching: ~86 set-state-in-effect lint errors signal waterfall fetches / stale closures across most pages.',
    'Fix BDM sidebar links (5/6/7-Year Balance) pointing to non-existent task categories.',
]:
    bullet(t)

# =========================================================
# RECOMMENDATION
# =========================================================
h1('6. Recommendation & Sequencing')
numbered('Run as OpenSpec changes: Phase 5 (Sellability & Trust) → Phase 6 (Reconciliation + e-invoice) → Phase 7 (ITR/TDS).', )
numbered('Phase 5 is fast and unblocks sales demos immediately — prioritize it before any new feature work.', )
numbered('Phases 6 & 7 are the competitive moat; aim to ship ITR/TDS before WebLedger completes its roadmap.', )
numbered('Keep the monthly+annual pricing edge and the CRM/HR/chat breadth as differentiators WebLedger cannot quickly match.', )
para('')
para('Bottom line: the codebase is architecturally strong (clean multi-tenancy, RBAC, billing). The gap to '
     '"sellable" is mostly trust/polish (Phase 5) plus two accounting-depth pushes (Phases 6–7). Executed in order, '
     'Bizotic One can credibly out-position WebLedger for small-to-mid Indian CA firms.', bold=True, color=BRAND)

out = 'Bizotic_vs_WebLedger_Comparison_and_Plan.docx'
doc.save(out)
print('WROTE', out)
