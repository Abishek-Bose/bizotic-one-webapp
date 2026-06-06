import { marked } from 'marked'

// File-less blog: posts live here as structured data with a markdown `content`
// body. Fully static — getAllPosts()/getPostBySlug() power the route, sitemap
// and OG images. Add a post by appending an object (newest first is fine; we
// sort by date). Keep slugs stable once published — they are the canonical URL.

const POSTS = [
  {
    slug: 'qrmp-vs-monthly-gst-returns',
    title: 'QRMP vs monthly GST returns: how to choose for each client',
    description:
      'A practical guide to the QRMP scheme versus monthly GSTR-1/3B filing — who qualifies, the cash-flow trade-offs, and how to decide per client.',
    date: '2026-06-02',
    author: 'Bizotic One Team',
    tags: ['GST', 'Compliance'],
    content: `Choosing between the **QRMP scheme** and regular **monthly filing** is one of the first decisions you make for every GST-registered client. Get it right and you save them time and working capital; get it wrong and you create needless monthly busywork.

## What QRMP actually is

QRMP — *Quarterly Return, Monthly Payment* — lets eligible taxpayers file **GSTR-1 and GSTR-3B quarterly** while paying tax **monthly** via a simple challan (PMT-06). It's available to taxpayers with aggregate turnover up to **₹5 crore** in the preceding financial year.

## Who should opt in

QRMP usually wins for:

- Small clients with **steady, predictable** monthly turnover
- Practices managing **many low-volume registrations** where four returns a year beats twelve
- Clients who mostly deal **B2C**, where invoice-level upload urgency is lower

## Who should stay monthly

Stick with monthly filing when the client:

- Has **B2B customers who need timely input-tax credit** — monthly GSTR-1 (or IFF) keeps their buyers happy
- Sees **lumpy or seasonal** turnover where quarterly reconciliation gets messy
- Is **approaching the ₹5 crore** threshold and will have to switch anyway

## The cash-flow nuance

Under QRMP, monthly tax can be paid two ways: the **Fixed Sum Method** (35% of last period's tax) or the **Self-Assessment Method** (actual liability). The fixed-sum route is simplest but can over- or under-pay in a volatile month — flag this for clients with swingy revenue.

## How Bizotic One helps

Bizotic One auto-detects whether each GSTIN is filing on a regular or QRMP cadence from the portal data, stores QRMP rows against the quarter-start month, and surfaces the right deadlines per client — so your team never files the wrong form for the wrong period.

> Rule of thumb: **B2B-heavy → monthly; small and B2C → QRMP.** When in doubt, model one quarter both ways before you opt in.`,
  },
  {
    slug: 'unified-workspace-busy-season',
    title: '5 ways a unified workspace cuts busy-season chaos for CA firms',
    description:
      'Filing season punishes fragmented tools. Here are five concrete ways one connected workspace for GST, billing, clients and tasks reduces busy-season stress.',
    date: '2026-05-20',
    author: 'Bizotic One Team',
    tags: ['Practice management', 'Productivity'],
    content: `Every practice knows the busy-season pattern: spreadsheets for deadlines, one tool for invoicing, WhatsApp for client documents, and a whiteboard for who's doing what. It works — until it doesn't. Here's where a single connected workspace pays for itself.

## 1. One deadline calendar, not five

When GST due dates, DSC expiries and client commitments live in **one place**, nothing slips through. Per-category, per-client deadline tracking means the work assigns itself instead of being remembered.

## 2. Documents attached to the client, not lost in chat

Client KYC, returns and notices belong **on the client record** — searchable, permissioned and shareable through a portal — not buried in a chat thread from three weeks ago.

## 3. Billing that follows the work

When invoicing sits **next to** the client and task data, you bill for what you actually did. Recurring invoices and payment tracking mean fewer "did we charge for that?" moments at month-end.

## 4. Portal-connected GST, not manual portal logins

Fetching returns, notices and taxpayer details **straight from the GST portal** removes dozens of manual logins a day during filing week — and removes the copy-paste errors that come with them.

## 5. Visibility for the partner, autonomy for the team

Role-based dashboards let partners see status across every client **at a glance**, while staff get exactly the work and access they need. Less status-chasing, more filing.

## The compounding effect

Each of these saves minutes. Across a 15-person practice in filing week, those minutes become **days** — and far fewer missed deadlines. That's the real case for consolidating onto one workspace like Bizotic One: not features for their own sake, but a calmer busy season.`,
  },
]

export function getAllPosts() {
  return [...POSTS].sort((a, b) => (a.date < b.date ? 1 : -1))
}

export function getPostBySlug(slug) {
  return POSTS.find((p) => p.slug === slug) || null
}

// Author-trusted markdown → HTML (synchronous, for static rendering).
export function renderMarkdown(md) {
  return marked.parse(md, { async: false })
}

export function readingTimeMinutes(md) {
  const words = md.trim().split(/\s+/).length
  return Math.max(1, Math.round(words / 200))
}

export function formatPostDate(iso) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}
