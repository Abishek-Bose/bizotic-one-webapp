# Generates the diagrams embedded in the Client Management & Control brief.
# Run: python scripts/gen_brief_diagrams.py  ->  writes PNGs into scripts/diagrams/
import os
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch

OUT = os.path.join(os.path.dirname(__file__), 'diagrams')
os.makedirs(OUT, exist_ok=True)

BRAND = '#1F4E79'
BRAND_L = '#DCE6F1'
GREEN = '#2E7D32'
GREEN_L = '#DDF0DE'
RED = '#C0392B'
RED_L = '#F6DDD9'
AMBER = '#B97700'
AMBER_L = '#FBEFD6'
GREY = '#555555'
GREY_L = '#ECECEC'
WHITE = '#FFFFFF'

plt.rcParams['font.family'] = 'DejaVu Sans'


def box(ax, x, y, w, h, text, fc=WHITE, ec=BRAND, tc=BRAND, fs=11, bold=True, lw=1.6, round_=0.04):
    p = FancyBboxPatch((x, y), w, h,
                       boxstyle=f'round,pad=0.02,rounding_size={round_}',
                       linewidth=lw, edgecolor=ec, facecolor=fc, zorder=2)
    ax.add_patch(p)
    ax.text(x + w / 2, y + h / 2, text, ha='center', va='center',
            fontsize=fs, color=tc, weight='bold' if bold else 'normal', zorder=3, wrap=True)
    return (x, y, w, h)


def arrow(ax, x1, y1, x2, y2, color=GREY, lw=1.8, style='-|>', ls='-'):
    a = FancyArrowPatch((x1, y1), (x2, y2), arrowstyle=style, mutation_scale=16,
                        color=color, lw=lw, linestyle=ls, zorder=1)
    ax.add_patch(a)


def new_ax(w=11, h=6):
    fig, ax = plt.subplots(figsize=(w, h))
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')
    return fig, ax


def save(fig, name):
    path = os.path.join(OUT, name)
    fig.savefig(path, dpi=150, bbox_inches='tight', facecolor='white')
    plt.close(fig)
    print('WROTE', path)


# =====================================================================
# 1. TWO LEVELS OF "CLIENT"
# =====================================================================
fig, ax = new_ax(11, 6.2)
ax.text(50, 96, 'The two meanings of "client"', ha='center', fontsize=15, weight='bold', color=BRAND)

box(ax, 26, 79, 48, 12, 'YOU — Bizotic One\n(the SaaS owner / seller)', fc=BRAND, ec=BRAND, tc=WHITE, fs=11)

# three tenant firms
firms = [(6, 'Firm A\n(CA practice)'), (38, 'Firm B\n(Tax consultant)'), (70, 'Firm C\n(CS / CMA)')]
for fx, label in firms:
    arrow(ax, 50, 80, fx + 12, 60, color=BRAND, lw=2)
    box(ax, fx, 47, 24, 13, label, fc=BRAND_L, ec=BRAND, tc=BRAND, fs=10.5)

ax.text(50, 64, 'sells a subscription to many firms (tenants)', ha='center', fontsize=10, color=GREY, style='italic')

# each firm -> its own clients via portal
ax.text(50, 41, "each firm invites ITS OWN end-clients into a read-only portal", ha='center',
        fontsize=10, color=GREEN, style='italic')
for fx, _ in firms:
    for i in range(3):
        cx = fx + 1 + i * 8
        arrow(ax, fx + 12, 47, cx + 3, 30, color=GREEN, lw=1.2)
        box(ax, cx, 20, 7.5, 9, 'end-\nclient', fc=GREEN_L, ec=GREEN, tc=GREEN, fs=7.5, lw=1.1, round_=0.06)

ax.text(50, 11, 'YOU control the FIRMS (via subscription).   Each FIRM controls its own end-clients (you never see them).',
        ha='center', fontsize=10, color=BRAND, weight='bold')
save(fig, 'fig1_two_levels.png')


# =====================================================================
# 2. MULTI-TENANCY ISOLATION
# =====================================================================
fig, ax = new_ax(11, 5.4)
ax.text(50, 95, 'One app, one database — sealed per-customer workspaces', ha='center', fontsize=14, weight='bold', color=BRAND)

box(ax, 38, 80, 24, 10, 'One Next.js app', fc=BRAND, ec=BRAND, tc=WHITE, fs=11)
box(ax, 33, 60, 34, 9, 'forOrg(organizationId) wrapper\nauto-adds "where org = yours"', fc=AMBER_L, ec=AMBER, tc=AMBER, fs=10)
arrow(ax, 50, 80, 50, 69.5, color=BRAND)

# DB cylinder-ish
box(ax, 8, 38, 84, 16, '', fc=GREY_L, ec=GREY, tc=GREY, fs=10, round_=0.03)
ax.text(50, 50, 'Shared Postgres database (Neon)', ha='center', fontsize=10, color=GREY, weight='bold')
for i, (label, col, colL) in enumerate([('Firm A rows', BRAND, BRAND_L),
                                          ('Firm B rows', GREEN, GREEN_L),
                                          ('Firm C rows', RED, RED_L)]):
    x = 13 + i * 26
    box(ax, x, 40, 22, 7, label + '\norganizationId = ' + chr(65 + i), fc=colL, ec=col, tc=col, fs=8.5, lw=1.2, round_=0.05)
arrow(ax, 50, 60, 50, 54.2, color=AMBER)

ax.text(50, 30, 'Result: Firm A can never read Firm B\'s data — even by mistake. Proven by automated isolation tests.',
        ha='center', fontsize=10, color=GREEN, weight='bold')
ax.text(50, 23, 'prisma/schema.prisma · src/lib/tenantPrisma.js · scripts/test_tenant_isolation.js',
        ha='center', fontsize=8.5, color=GREY, style='italic')
save(fig, 'fig2_tenancy.png')


# =====================================================================
# 3. ONBOARDING / ACCESS FLOW
# =====================================================================
fig, ax = new_ax(11, 4.2)
ax.text(50, 92, 'Giving a customer access — self-service flow', ha='center', fontsize=14, weight='bold', color=BRAND)

steps = [
    ('1. Sign up', '/signup', BRAND),
    ('2. Verify email', 'SES link', BRAND),
    ('3. Onboard', 'firm profile', BRAND),
    ('4. Trial starts', '14 days', GREEN),
    ('5. Use app', 'own workspace', GREEN),
    ('6. Upgrade', 'Razorpay', AMBER),
]
n = len(steps)
w = 13.5
gap = (100 - n * w) / (n + 1)
y = 50
for i, (t, sub, col) in enumerate(steps):
    x = gap + i * (w + gap)
    colL = {BRAND: BRAND_L, GREEN: GREEN_L, AMBER: AMBER_L}[col]
    box(ax, x, y, w, 16, t + '\n' + sub, fc=colL, ec=col, tc=col, fs=9)
    if i < n - 1:
        nx = gap + (i + 1) * (w + gap)
        arrow(ax, x + w, y + 8, nx, y + 8, color=GREY, lw=1.8)

ax.text(50, 30, 'No manual work from you: the firm onboards itself and the 14-day trial clock starts automatically.',
        ha='center', fontsize=10, color=BRAND, weight='bold')
ax.text(50, 23, 'src/app/api/auth/signup · /api/auth/verify · /api/onboarding · /api/billing/checkout',
        ha='center', fontsize=8.5, color=GREY, style='italic')
save(fig, 'fig3_onboarding.png')


# =====================================================================
# 4. SUBSCRIPTION STATE MACHINE
# =====================================================================
fig, ax = new_ax(11, 5.0)
ax.text(50, 95, 'Subscription status = the access switch', ha='center', fontsize=14, weight='bold', color=BRAND)

trial = box(ax, 6, 62, 22, 13, 'TRIALING\n(14 days)\nFULL ACCESS', fc=GREEN_L, ec=GREEN, tc=GREEN, fs=9.5)
active = box(ax, 39, 62, 22, 13, 'ACTIVE\n(paying)\nFULL ACCESS', fc=GREEN_L, ec=GREEN, tc=GREEN, fs=9.5)
pastdue = box(ax, 72, 62, 22, 13, 'PAST_DUE\n(payment failed)\ngrace then limit', fc=AMBER_L, ec=AMBER, tc=AMBER, fs=9)
paused = box(ax, 28, 24, 22, 13, 'PAUSED\nBLOCKED', fc=RED_L, ec=RED, tc=RED, fs=10)
cancelled = box(ax, 56, 24, 22, 13, 'CANCELLED\nBLOCKED', fc=RED_L, ec=RED, tc=RED, fs=10)

arrow(ax, 28, 68.5, 39, 68.5, color=GREEN, lw=2)         # trial -> active (upgrade)
ax.text(33.5, 71, 'upgrade', ha='center', fontsize=8, color=GREEN)
arrow(ax, 61, 68.5, 72, 68.5, color=AMBER, lw=2)         # active -> pastdue
arrow(ax, 78, 62, 67, 37, color=RED, lw=1.8)             # pastdue -> cancelled
arrow(ax, 50, 62, 39, 37, color=RED, lw=1.8)             # active -> paused
arrow(ax, 17, 62, 30, 37, color=RED, lw=1.8, ls='--')    # trial -> cancelled (expired, no pay)
ax.text(20, 47, 'trial expires,\nno payment', ha='center', fontsize=7.5, color=RED, style='italic')

ax.text(50, 11, 'You flip these states by pausing / cancelling / changing the plan in Razorpay; the webhook updates access.',
        ha='center', fontsize=10, color=BRAND, weight='bold')
save(fig, 'fig4_states.png')


# =====================================================================
# 5. PROPOSED OWNER CONTROL PANEL (wireframe mockup)
# =====================================================================
fig, ax = new_ax(11, 5.6)
# browser chrome
box(ax, 4, 8, 92, 84, '', fc=WHITE, ec=GREY, tc=GREY, round_=0.02, lw=1.4)
box(ax, 4, 84, 92, 8, '', fc=GREY_L, ec=GREY, tc=GREY, round_=0.02, lw=1.0)
for i, c in enumerate(['#E74C3C', '#F1C40F', '#2ECC71']):
    circ = plt.Circle((9 + i * 3, 88), 1.0, color=c, zorder=4)
    ax.add_patch(circ)
ax.text(22, 88, 'app/platform/customers   (PROPOSED — does not exist yet)', ha='left', va='center',
        fontsize=9.5, color=GREY, style='italic')

ax.text(9, 78, 'Platform Owner · Customers', ha='left', fontsize=13, weight='bold', color=BRAND)
ax.text(93, 78, '142 firms · 31 trialing · 6 past-due', ha='right', fontsize=8.5, color=GREY)

# table header
cols = [('Firm', 9), ('Plan', 38), ('Status', 52), ('Trial ends', 66), ('Users', 80), ('Actions', 88)]
ax.add_patch(FancyBboxPatch((6, 66), 88, 6, boxstyle='round,pad=0.01,rounding_size=0.02',
                            fc=BRAND, ec=BRAND, zorder=2))
for label, cx in cols:
    ax.text(cx, 69, label, ha='left', va='center', fontsize=9, color=WHITE, weight='bold', zorder=3)

rows = [
    ('Sharma & Co', 'Business', 'ACTIVE', GREEN, '—', '12'),
    ('Patel Tax LLP', 'Standard', 'TRIALING', AMBER, '3 days', '4'),
    ('Verma Associates', 'Basic', 'PAST_DUE', RED, '—', '1'),
    ('Iyer & Rao CA', 'Business', 'ACTIVE', GREEN, '—', '9'),
    ('Khan Consulting', 'Standard', 'PAUSED', RED, '—', '5'),
]
ry = 60
for firm, plan, status, scol, trial_, users in rows:
    ax.text(9, ry, firm, ha='left', va='center', fontsize=8.5, color='#222222')
    ax.text(38, ry, plan, ha='left', va='center', fontsize=8.5, color='#222222')
    box(ax, 51, ry - 1.6, 12, 3.4, status, fc=WHITE, ec=scol, tc=scol, fs=7.5, lw=1.2, round_=0.2)
    ax.text(66, ry, trial_, ha='left', va='center', fontsize=8.5, color='#222222')
    ax.text(81, ry, users, ha='left', va='center', fontsize=8.5, color='#222222')
    # action buttons
    box(ax, 86, ry - 1.6, 5.3, 3.4, 'Suspend', fc=RED_L, ec=RED, tc=RED, fs=6.5, lw=1.0, round_=0.2)
    ry -= 7

ax.text(50, 14, 'Recommended build (Section 7): list all firms · suspend / change plan / extend trial · "view as" for support.',
        ha='center', fontsize=8.3, color=BRAND, weight='bold')
save(fig, 'fig5_owner_panel.png')

print('All diagrams written to', OUT)
