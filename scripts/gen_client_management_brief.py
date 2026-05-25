# Generates the "How you manage, give access to, and control your clients when
# selling Bizotic One as a SaaS (like WebLedger)" Word brief.
# Run: python scripts/gen_client_management_brief.py
from docx import Document
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import datetime
import os

DIAGRAMS = os.path.join(os.path.dirname(__file__), 'diagrams')
SHOTS = os.path.join(os.path.dirname(__file__), 'screenshots')

BRAND = RGBColor(0x1F, 0x4E, 0x79)      # deep blue
ACCENT = RGBColor(0xC0, 0x39, 0x2B)     # red for risk / missing
GREEN = RGBColor(0x2E, 0x7D, 0x32)
AMBER = RGBColor(0xB9, 0x77, 0x00)
GREY = RGBColor(0x55, 0x55, 0x55)

doc = Document()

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


def _embed(path, caption, width):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run().add_picture(path, width=Inches(width))
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = cap.add_run(caption)
    r.italic = True
    r.font.size = Pt(9)
    r.font.color.rgb = GREY
    doc.add_paragraph()


def figure(filename, caption, width=6.4):
    _embed(os.path.join(DIAGRAMS, filename), caption, width)


def screenshot(filename, caption, width=6.0):
    _embed(os.path.join(SHOTS, filename), 'Screenshot — ' + caption, width)


# =========================================================
# TITLE PAGE
# =========================================================
title = doc.add_paragraph()
title.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = title.add_run('Bizotic One')
r.bold = True
r.font.size = Pt(30)
r.font.color.rgb = BRAND

sub = doc.add_paragraph()
sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = sub.add_run('Selling It as a SaaS (like WebLedger):\nHow You Manage Clients, Give Them Access, and Control Them')
r.font.size = Pt(15)
r.font.color.rgb = GREY

doc.add_paragraph()
meta = doc.add_paragraph()
meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = meta.add_run('Prepared: ' + datetime.date.today().strftime('%d %B %Y') +
                 '   |   Based on a direct audit of the current codebase')
r.font.size = Pt(10)
r.font.color.rgb = GREY
r.italic = True

doc.add_paragraph()
note = doc.add_paragraph()
note.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = note.add_run('This brief explains what the product can do today, the exact steps to onboard and control a paying '
                 'customer, and the one control-plane gap you must close before scaling sales.')
r.font.size = Pt(9.5)
r.font.color.rgb = GREY
r.italic = True

doc.add_page_break()

# =========================================================
# 0. THE TWO MEANINGS OF "CLIENT" — READ THIS FIRST
# =========================================================
h1('1. First, two different "clients" — don\'t mix them up')
para('When you sell Bizotic One like WebLedger, the word "client" means two completely different things, and the '
     'system controls each one differently. Getting this clear is the whole answer to your question.', )

table(
    ['', 'Level 1 — YOUR client (the buyer)', 'Level 2 — THEIR client (the end customer)'],
    [
        ['Who', 'A CA / CS / tax firm or business that pays you a subscription', 'A taxpayer / business that the firm does accounting for'],
        ['Called in the code', 'Organization (a "tenant")', 'Client record + ClientPortalUser'],
        ['Logs in at', '/login  (full staff app)', '/portal/login  (read-mostly portal)'],
        ['You control them via', 'Subscription / plan / trial (Razorpay)', 'The firm controls them, not you'],
        ['Sees', 'The whole CRM/ERP for their own firm only', 'Only their own invoices, filings & documents'],
    ],
    widths=[1.1, 2.9, 2.9]
)
para('So "give access to a client and control him" splits into two jobs:', bold=True, color=BRAND)
numbered('Onboard a FIRM, give it a login and a workspace, then control it through its subscription (trial, plan '
         'limits, suspend) — this is YOUR job as the SaaS owner.')
numbered('Each firm in turn invites and controls ITS OWN clients through the client portal — that happens inside '
         'their workspace and you never touch their data.')
figure('fig1_two_levels.png',
       'Figure 1 — The two-level model: you sell to many firms (tenants); each firm runs its own end-clients.')
para('The rest of this document follows that split: Sections 2–5 are how YOU run your customers; Section 6 is how '
     'each customer runs theirs; Section 7 is the gap and what to build next.', italic=True, color=GREY)

# =========================================================
# 2. HOW THE SYSTEM KEEPS CUSTOMERS SEPARATE (multi-tenancy)
# =========================================================
h1('2. How one system safely holds many customers (multi-tenancy)')
para('Every customer (firm) is an Organization. All their data — clients, invoices, GST filings, staff, tasks — '
     'carries that organization\'s id, and the database layer automatically adds "where organizationId = yours" to '
     'every read and write. One firm can never see another firm\'s data, even by accident.', )

table(
    ['Mechanism', 'What it guarantees', 'Where'],
    [
        ['Organization model', 'One row per paying firm: name, slug, GSTIN, team size, onboarded date', 'prisma/schema.prisma'],
        ['organizationId on ~58 models', 'Every business record is stamped with its owner firm', 'prisma/schema.prisma'],
        ['forOrg() query wrapper', 'Auto-injects the firm filter into every query — no leak possible', 'src/lib/tenantPrisma.js'],
        ['Per-firm uniqueness', 'Invoice numbers, client codes, roles are unique within a firm, not globally', 'schema @@unique([organizationId, ...])'],
        ['Isolation tests', 'Automated tests prove one tenant cannot read another', 'scripts/test_tenant_isolation.js'],
    ],
    widths=[1.9, 3.4, 1.8]
)
para('In plain terms: you run ONE application and ONE database, but each customer experiences a private, sealed '
     'workspace. This is exactly the model WebLedger uses, and it is already built and tested here.',
     color=GREEN)
figure('fig2_tenancy.png',
       'Figure 2 — One app and one database, with an automatic per-firm filter that makes cross-tenant leaks impossible.')
screenshot('04_admin_dashboard.png',
           'the private workspace a firm lands in after login. Every firm sees this same shell, but only its own data.')

# =========================================================
# 3. GIVING A CUSTOMER ACCESS (signup -> trial -> onboarding)
# =========================================================
h1('3. Giving a customer access — the join flow')
para('A new firm gets access on its own, with no manual work from you. The flow already exists end-to-end:', )

figure('fig3_onboarding.png',
       'Figure 3 — The self-service join flow: sign up, verify, onboard, 14-day trial, then upgrade via Razorpay.')
screenshot('01_signup.png', 'step 1 — the public sign-up screen where a firm creates its workspace (/signup).')
screenshot('06_onboarding.png', 'step 4 — the onboarding wizard that collects firm details and starts the 14-day trial.')

numbered('The firm visits the marketing site and clicks "Start free trial" (or books a demo via the new Book Demo '
         'popup). ', bold_lead='Sign up. ')
numbered('At /signup they enter firm name, their name, email, password. The system atomically creates the '
         'Organization + the first User (marked as the org-owner) + an email-verification token, then emails a '
         'verification link via AWS SES.', bold_lead='Create workspace. ')
numbered('The owner clicks the link; their email is marked verified and they can log in.', bold_lead='Verify email. ')
numbered('A short wizard collects firm GSTIN and team size, stamps onboardedAt, seeds the firm\'s roles & '
         'permissions, and starts a 14-day free trial (a Subscription row with status = TRIALING, trialEndsAt = '
         'today + 14 days).', bold_lead='Onboard. ')
numbered('The owner lands in the full dashboard with their own private workspace, ready to add staff and clients.',
         bold_lead='Use it. ')

table(
    ['Step', 'Route / file', 'Result'],
    [
        ['Signup form', 'src/app/signup/page.js', 'Firm + owner account requested'],
        ['Signup handler', 'src/app/api/auth/signup/route.js', 'Organization + User + verify token created'],
        ['Email verify', 'src/app/api/auth/verify/[token]', 'Account activated'],
        ['Onboarding', 'src/app/onboarding + /api/onboarding', 'Profile saved, 14-day trial started, RBAC seeded'],
    ],
    widths=[1.5, 3.0, 2.6]
)
para('Key point: access is self-service and instant. You are not creating accounts by hand — the customer onboards '
     'themselves and the trial clock starts automatically.', bold=True, color=BRAND)

# =========================================================
# 4. ACCESS *INSIDE* A CUSTOMER (roles for the firm's own staff)
# =========================================================
h1('4. Access control inside each customer (staff roles)')
para('Once a firm is in, its owner controls who on their team can do what. This is the RBAC system — the firm '
     'owner\'s tool, not yours, but worth understanding because it is a selling point.', )

table(
    ['Role', 'Typical use', 'Can do'],
    [
        ['admin / org-owner', 'The firm\'s principal / partner', 'Everything, including billing & roles'],
        ['sub-admin', 'Senior manager', 'Everything except managing roles'],
        ['bdm', 'Business development', 'Create clients/invoices/deals/leads; no deletes'],
        ['team_leader', 'Team lead', 'Assign tasks, review reports, create deals/leads'],
        ['team_member', 'Staff accountant', 'Own work: attendance, reports, assigned tasks'],
    ],
    widths=[1.6, 2.2, 3.2]
)
bullet('~55 fine-grained permissions across modules (Clients, Invoices, GST, Tasks, Reports, Attendance, Roles).',)
bullet('Per-user overrides: the firm can grant or revoke a single permission for one person without changing roles.',)
bullet('The number of staff a firm can add is capped by its subscription plan (see next section).',)
para('Files: src/lib/rbac.js, src/lib/roles.js, and the per-firm Role / Permission / UserPermissionOverride tables.',
     italic=True, color=GREY)

# =========================================================
# 5. CONTROLLING A CUSTOMER (billing, plans, suspend)
# =========================================================
h1('5. Controlling a customer — billing, plans & cut-off')
para('This is the heart of "how do I control him." You control a paying firm through its subscription. The plan '
     'decides how much they can use; the subscription status decides whether they get in at all.', )

h2('5.1 Plans and what they unlock')
table(
    ['Plan', 'Users', 'Workboards', 'GST credits', 'AI'],
    [
        ['Basic', '1', '3', '100', 'No'],
        ['Standard', '5', '15', '1,000', 'Yes'],
        ['Business (popular)', '15', '30', '5,000', 'Yes'],
        ['Enterprise', 'Unlimited', 'Unlimited', 'Unlimited', 'Yes'],
    ],
    widths=[1.8, 1.2, 1.4, 1.4, 0.9]
)
para('Each plan exists in both MONTHLY and ANNUAL cycles (a packaging edge over WebLedger, which is annual-only). '
     'Limits are enforced in code (src/lib/plans.js): a Basic firm literally cannot add a 2nd user or burn more than '
     '100 GST-portal credits in a period.', )
screenshot('02_pricing_plans.png', 'the public pricing page — the plan ladder a prospect sees before signing up.')

h2('5.2 Subscription states = the access switch')
table(
    ['Status', 'Meaning', 'Access'],
    [
        ['TRIALING', 'In the free 14-day trial', ('Full access', GREEN)],
        ['ACTIVE', 'Paying, subscription healthy', ('Full access', GREEN)],
        ['PAST_DUE', 'A payment failed; retrying', ('Access continues during grace, then restrict', AMBER)],
        ['PAUSED', 'You/they paused the subscription', ('Blocked', ACCENT)],
        ['CANCELLED', 'Subscription ended', ('Blocked', ACCENT)],
    ],
    widths=[1.4, 2.9, 2.8]
)
figure('fig4_states.png',
       'Figure 4 — Subscription status is the access switch; you flip it through Razorpay and the webhook applies it.')

h2('5.3 How money & status actually move (Razorpay)')
bullet('The org-owner upgrades via /api/billing/checkout, which creates a Razorpay subscription and returns a pay link.',)
bullet('Razorpay calls your webhook (/api/billing/razorpay/webhook) on every event — activated, charged, paused, '
       'cancelled, payment-failed — and the system flips the Subscription status and resets GST credits accordingly.',)
bullet('Every webhook is signature-verified and idempotent (recorded in WebhookEvent), so a replay can\'t double-charge '
       'or double-apply.',)
bullet('Billing invoices and payments are stored (BillingInvoice / BillingPayment) for your records.',)
para('Files: src/app/api/billing/checkout/route.js, src/app/api/billing/razorpay/webhook/route.js, src/lib/razorpay.js, '
     'src/lib/plans.js.', italic=True, color=GREY)
screenshot('05_billing_plans.png',
           'the in-app billing page — shows the firm\'s current plan & status and lets the org-owner upgrade. '
           'This is also the wall an expired trial hits.')

# =========================================================
# 6. THE CUSTOMER'S OWN CLIENTS (the portal)
# =========================================================
h1('6. How each customer controls THEIR clients (the portal)')
para('A firm doesn\'t just use the system internally — it can invite its own end-clients into a limited portal. This '
     'is a feature you sell, and it runs entirely inside the firm\'s workspace. You, the SaaS owner, never see or '
     'touch these end-clients.', )

bullet('Firm staff create a Client record, then invite that client to the portal by email.',)
bullet('The client logs in at /portal/login with a passwordless 6-digit email OTP (no password to manage).',)
bullet('Their session is locked to exactly one client inside one firm — they cannot see any other client or firm.',)
bullet('What they can see: GST filing status, their invoices (with PDF + online payment), shared documents, '
       'deadlines, document requests from the firm, and a notifications feed.',)
bullet('The firm controls them: activate/deactivate the portal user, decide what documents are shared, raise requests.',)
para('This runs on a separate, sealed login lane (portal_token with audience "portal", PORTAL_JWT_SECRET) so portal '
     'clients can never reach the staff app. Files: src/app/portal/, src/app/api/portal/, src/lib/portalAuth.js. '
     'Isolation is proven by scripts/test_portal_isolation.js.', italic=True, color=GREY)
screenshot('03_portal_login.png',
           'the client-portal login — a firm\'s end-client signs in passwordlessly with a one-time email code (/portal/login).',
           width=5.2)

# =========================================================
# 7. THE GAP YOU MUST CLOSE
# =========================================================
h1('7. The one big gap: you have no "owner control panel" yet')
para('Everything above works — but there is currently NO super-admin / platform-owner dashboard. As the seller, you '
     'cannot today log into Bizotic One and see all your customers, suspend one, change a plan, or log in as them to '
     'help. This is the single most important thing to build before you scale sales.', bold=True, color=ACCENT)

table(
    ['What you\'d expect as the SaaS owner', 'Status today', 'Workaround for now'],
    [
        ['See a list of all customer firms', ('Missing', ACCENT), 'Query the database directly'],
        ['Suspend / reactivate a firm', ('Missing', ACCENT), 'Pause the subscription in Razorpay'],
        ['Change a firm\'s plan manually', ('Missing', ACCENT), 'Do it in the Razorpay dashboard'],
        ['"Log in as" a firm to support them', ('Missing', ACCENT), 'Not possible — ask them to screen-share'],
        ['See usage / who is about to churn', ('Missing', ACCENT), 'No view'],
        ['Enforce trial expiry (auto cut-off)', ('Partial / not enforced', AMBER), 'trialEndsAt is stored but not gated'],
    ],
    widths=[3.0, 1.6, 2.2]
)
para('Right now Razorpay\'s own dashboard is your real control panel: it is where you can pause, cancel, or change a '
     'customer\'s billing. That works for a handful of customers but becomes painful as you grow.', color=GREY)

figure('fig5_owner_panel.png',
       'Figure 5 — Wireframe of the proposed platform-owner control panel (does NOT exist yet — this is the recommended build).')

h2('7.1 What to build (recommended next change)')
numbered('A platform-owner role (a true super-admin, separate from a firm\'s admin) and a guarded /platform area.',)
numbered('A customers table: every Organization with plan, status, trial end, user count, last activity — searchable.',)
numbered('One-click controls: suspend / reactivate / change plan / extend trial, writing to the Subscription row.',)
numbered('Trial enforcement gate: when trialEndsAt passes and there is no active subscription, block the app and show '
         'an upgrade wall (the checkout flow already exists — it just isn\'t surfaced).',)
numbered('Safe "impersonate / view as" for support, with an audit log of every time you enter a customer\'s workspace.',)
para('This is a contained, well-scoped build because the foundations — Organization, Subscription, plan limits, '
     'Razorpay webhooks, RBAC — are all already in place. You are adding a control surface on top, not new plumbing.',
     color=GREEN)

# =========================================================
# 8. STEP-BY-STEP: ONBOARD AND CONTROL ONE CUSTOMER TODAY
# =========================================================
h1('8. Cheat-sheet: onboard and control one customer today')
para('Using only what exists right now:', italic=True, color=GREY)
numbered('Send them to the marketing site → Start free trial / Book a demo.', bold_lead='Acquire. ')
numbered('They self-sign-up, verify email, finish onboarding → 14-day trial starts automatically.', bold_lead='Provision. ')
numbered('They add their staff (within plan limits) and assign roles; they invite their own clients to the portal.',
         bold_lead='They set up. ')
numbered('Before day 14 they upgrade via the in-app checkout → Razorpay subscription → status becomes ACTIVE.',
         bold_lead='Convert. ')
numbered('To pause, change plan, or cancel a customer, do it in the Razorpay dashboard; the webhook updates their '
         'access automatically.', bold_lead='Control. ')
numbered('Until the owner panel (Section 7) is built, keep a simple spreadsheet/DB query for the customer list and '
         'renewal dates.', bold_lead='Track. ')

para('')
para('Bottom line: the access side ("give a client access") is fully built and self-service. The control side '
     '("control him") works through subscriptions and Razorpay today, but to control customers comfortably at scale '
     'you should build the platform-owner panel and turn on trial enforcement (Section 7).',
     bold=True, color=BRAND)

out = 'Bizotic_One_Client_Management_and_Control.docx'
try:
    doc.save(out)
except PermissionError:
    out = 'Bizotic_One_Client_Management_and_Control_' + datetime.datetime.now().strftime('%H%M%S') + '.docx'
    doc.save(out)
    print('NOTE: target file was locked (open in Word?); saved as', out, 'instead.')
print('WROTE', out)
